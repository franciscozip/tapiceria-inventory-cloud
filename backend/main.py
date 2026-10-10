"""
================================================================================
Módulo: main.py
Descripción: Backend API REST para el Gestor de Inventario de Tapicería Cuero Vivo.
             Implementa un endpoint de consultas en lenguaje natural (Text-to-SQL)
             que utiliza un modelo LLM local (Qwen2.5-Coder vía Ollama) para
             traducir preguntas en español a consultas SQL ejecutables sobre
             PostgreSQL (Supabase).

Autor: Francisco Aguilar Castrillo
Curso: Metodologías Ágiles de Desarrollo (16-0629)
Fecha: Octubre 2026
Versión: 0.2.0

Arquitectura:
    Usuario → FastAPI → Ollama (LLM local) → Supabase (PostgreSQL) → Respuesta JSON
================================================================================
"""

# ==============================================================================
# IMPORTACIONES
# ==============================================================================
# FastAPI: framework web asíncrono de alto rendimiento para construir APIs REST.
# HTTPException: permite lanzar respuestas HTTP con códigos de error específicos.
from fastapi import FastAPI, HTTPException

# CORSMiddleware: habilita el intercambio de recursos entre distintos orígenes.
# Necesario cuando el frontend (GitHub Pages) y el backend (Render) están en
# dominios diferentes y necesitan comunicarse vía AJAX/fetch.
from fastapi.middleware.cors import CORSMiddleware

# BaseModel: clase base de Pydantic que proporciona validación automática de datos,
# serialización y documentación de esquemas sin código adicional.
from pydantic import BaseModel

# os: acceso a variables de entorno del sistema operativo (usado para leer
# credenciales sensibles que no deben estar hardcodeadas en el código fuente).
import os

# httpx: cliente HTTP asíncrono moderno con soporte nativo para async/await.
# Se usa para comunicarse con el servidor de Ollama sin bloquear el event loop.
import httpx

# psycopg: driver oficial de PostgreSQL para Python (versión 3.x). Ofrece
# conexiones seguras con soporte para parámetros preparados (anti-SQL injection).
import psycopg

# load_dotenv: utilidad que carga las variables definidas en el archivo .env
# al entorno del proceso. Sigue el principio de "configuración externa al código".
from dotenv import load_dotenv


# ==============================================================================
# CONFIGURACIÓN DE ENTORNO
# ==============================================================================
# Carga las variables de entorno desde el archivo .env ubicado en la raíz del
# backend. Esto permite mantener credenciales (URL de Supabase, contraseñas)
# fuera del repositorio de código, cumpliendo con las buenas prácticas de
# seguridad (OWASP A02: Cryptographic Failures y A05: Security Misconfiguration).
load_dotenv()


# ==============================================================================
# INICIALIZACIÓN DE LA APLICACIÓN FASTAPI
# ==============================================================================
# Se instancia la aplicación con metadatos que alimentan automáticamente la
# documentación OpenAPI/Swagger generada en /docs y /redoc.
app = FastAPI(
    title="Tapicería API",
    description="Backend del Gestor de Inventario para Tapicería Cuero Vivo",
    version="0.2.0",
)

# ------------------------------------------------------------------------------
# Middleware CORS (Cross-Origin Resource Sharing)
# ------------------------------------------------------------------------------
# Sin esta configuración, el navegador bloquearía las peticiones del frontend
# al backend por tratarse de orígenes distintos (política de seguridad del
# navegador). En un entorno productivo, el parámetro `allow_origins` debería
# restringirse al dominio específico del frontend para mitigar riesgos de CSRF.
# ------------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # TODO: restringir al dominio del frontend en prod.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# ESQUEMA DE LA BASE DE DATOS (CONTEXTO PARA EL LLM)
# ==============================================================================
# Este texto se inyecta en el prompt enviado al modelo de lenguaje. Actúa como
# "contexto estructurado" que le indica al LLM qué tablas y columnas existen,
# reduciendo drásticamente las alucinaciones (generación de tablas inexistentes)
# y garantizando consultas sintácticamente válidas contra PostgreSQL.
#
# Es equivalente a un esquema mínimo en formato de texto plano, elegido sobre
# formatos como JSON o SQL DDL por su mejor desempeño en modelos de 7B
# parámetros que tienen ventanas de contexto limitadas.
# ==============================================================================
ESQUEMA_BD = """
Tablas disponibles en la base de datos PostgreSQL:

1. Rol (id_rol, nombre_rol, descripcion, estado)
   - Catálogo de roles del taller: Maestro Tapicero, Costurero, Cortador, etc.

2. EstadoOrden (id_estado, nombre)
   - Estados por los que pasa una orden: Pendiente, En proceso, Finalizada, etc.

3. TipoMaterial (id_tipo_material, nombre)
   - Categorías de materiales: Cuero, Tela, Espuma, Pegamento, Metal, Hilo.

4. TipoTapizado (id_tipo_tapizado, nombre)
   - Tipos de trabajo: Sofá, Silla, Restauración, Personalizado, Cabecera.

5. Material (id_material, nombre, id_tipo_material, unidad_medida, estado)

6. Inventario (id_inventario, id_material, cantidad, ubicacion, lote, estado)

7. Persona (id_persona, cedula, nombre, apellido1, apellido2, telefono, email)

8. Empleado (id_empleado, id_persona, puesto, experiencia, estado)

9. OrdenTrabajo (id_orden, id_cliente, descripcion, fecha_creacion, fecha_fin_estimada, id_estado, id_tipo_tapizado, prioridad)
"""


# ==============================================================================
# MODELOS DE DATOS (PYDANTIC)
# ==============================================================================
class ConsultaRequest(BaseModel):
    """
    Modelo de entrada para el endpoint /api/text-to-sql.

    Define la estructura esperada del cuerpo (body) de la petición POST.
    Pydantic valida automáticamente que:
      - El campo 'pregunta' esté presente.
      - El valor sea de tipo string.
      - Se devuelva un error HTTP 422 si la validación falla.

    Attributes:
        pregunta (str): Pregunta del usuario en lenguaje natural (ej.
                        "¿Qué categorías de materiales hay?").
    """
    pregunta: str


# ==============================================================================
# ENDPOINTS DE UTILIDAD (HEALTH CHECKS)
# ==============================================================================
@app.get("/", tags=["Sistema"])
def read_root():
    """
    Endpoint raíz de bienvenida.

    Utilizado por herramientas de monitoreo y balanceadores de carga para
    verificar que el servicio está activo tras un despliegue.
    """
    return {
        "status": "ok",
        "message": "Backend de Tapicería funcionando 🚀",
        "version": "0.2.0",
    }


@app.get("/health", tags=["Sistema"])
def health_check():
    """
    Endpoint de verificación de salud (liveness probe).

    Estándar en arquitecturas cloud-native (Kubernetes, Cloud Run, Render)
    para determinar si el contenedor debe seguir recibiendo tráfico.
    """
    return {"status": "healthy"}


# ==============================================================================
# ENDPOINT PRINCIPAL: TEXT-TO-SQL
# ==============================================================================
@app.post("/api/text-to-sql", tags=["IA"])
async def text_to_sql(request: ConsultaRequest):
    """
    Convierte una pregunta en lenguaje natural a SQL y devuelve los resultados.

    Flujo de ejecución:
        1. Valida la entrada del usuario.
        2. Construye un prompt con el esquema de la BD como contexto.
        3. Invoca al LLM local (Ollama + Qwen2.5-Coder) para generar el SQL.
        4. Sanitiza y valida la consulta generada (solo SELECT).
        5. Ejecuta la consulta contra Supabase (PostgreSQL).
        6. Devuelve los resultados en formato JSON estructurado.

    Args:
        request (ConsultaRequest): Objeto con la pregunta del usuario.

    Returns:
        dict: Diccionario con la pregunta original, el SQL generado,
              el total de filas y la lista de resultados.

    Raises:
        HTTPException 400: Si la pregunta está vacía o el SQL no es un SELECT.
        HTTPException 500: Si falla la conexión con Ollama o con Supabase.
    """

    # --------------------------------------------------------------------------
    # PASO 1: Validación de entrada
    # --------------------------------------------------------------------------
    # Se eliminan espacios en blanco iniciales y finales. Si tras la limpieza
    # la cadena queda vacía, se rechaza la petición con un error de cliente (400)
    # para evitar procesar consultas triviales que consumirían recursos del LLM.
    pregunta = request.pregunta.strip()
    if not pregunta:
        raise HTTPException(status_code=400, detail="La pregunta no puede estar vacía")

    # --------------------------------------------------------------------------
    # PASO 2: Construcción del prompt para el LLM
    # --------------------------------------------------------------------------
    # Se utiliza una f-string para inyectar el esquema y la pregunta del usuario
    # en una plantilla con instrucciones explícitas. Las "REGLAS ESTRICTAS"
    # reducen la variabilidad del modelo y aseguran un formato de salida
    # predecible y parseable (patrón conocido como "prompt engineering").
    prompt = f"""Eres un experto en PostgreSQL. Convierte la siguiente pregunta en español a una consulta SQL válida.

REGLAS ESTRICTAS:
- Devuelve SOLO la consulta SQL, sin explicaciones, sin markdown, sin ```sql.
- La consulta debe empezar con SELECT.
- Usa únicamente las tablas y columnas del esquema proporcionado.
- Si el usuario pregunta por "categorías", "tipos" o "clases", interpreta que se refiere a los catálogos (Rol, TipoMaterial, TipoTapizado, EstadoOrden).

ESQUEMA DE LA BASE DE DATOS:
{ESQUEMA_BD}

PREGUNTA DEL USUARIO: {pregunta}

CONSULTA SQL:"""

    # --------------------------------------------------------------------------
    # PASO 3: Invocación al LLM local (Ollama)
    # --------------------------------------------------------------------------
    # Se utiliza httpx.AsyncClient para no bloquear el event loop de FastAPI
    # mientras el modelo genera la respuesta. El timeout de 60s contempla
    # el tiempo de carga inicial del modelo en VRAM.
    #
    # Parámetros clave:
    #   - model: identificador del modelo descargado en Ollama.
    #   - stream: False → se espera la respuesta completa antes de responder.
    #   - temperature: 0.1 → salidas determinísticas, ideal para SQL (no creatividad).
    # --------------------------------------------------------------------------
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "http://localhost:11434/api/generate",
                json={
                    "model": "qwen2.5-coder:7b",
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.1}
                }
            )
            response.raise_for_status()  # Lanza excepción si el status >= 400.
            sql_generado = response.json().get("response", "").strip()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al llamar a Ollama: {str(e)}")

    # --------------------------------------------------------------------------
    # PASO 4: Sanitización de la salida del LLM
    # --------------------------------------------------------------------------
    # Aunque el prompt prohíbe markdown, los LLM pueden incluir bloques de código
    # (```sql ... ```) por sesgo de entrenamiento. Este bloque los elimina con
    # regex para obtener SQL puro y ejecutable. También se elimina el punto y
    # coma final para normalizar la consulta antes de la validación.
    # --------------------------------------------------------------------------
    sql_limpio = sql_generado
    if "```" in sql_limpio:
        import re
        match = re.search(r"```(?:sql)?\s*(.*?)```", sql_limpio, re.DOTALL)
        if match:
            sql_limpio = match.group(1).strip()
    sql_limpio = sql_limpio.rstrip(";").strip()

    # --------------------------------------------------------------------------
    # PASO 5: Validación de seguridad (defensa en profundidad)
    # --------------------------------------------------------------------------
    # Control crítico de seguridad: se verifica que la consulta generada
    # comience con SELECT. Esto previene que un prompt malicioso induzca al
    # LLM a generar consultas destructivas (DROP, DELETE, UPDATE, TRUNCATE)
    # que comprometerían la integridad de los datos.
    #
    # En producción, se recomienda complementar con:
    #   - Usuario de BD con permisos de solo lectura.
    #   - Lista blanca de tablas permitidas.
    #   - Análisis del árbol de sintaxis (AST) de la consulta.
    # --------------------------------------------------------------------------
    if not sql_limpio.lower().startswith("select"):
        raise HTTPException(
            status_code=400,
            detail=f"La IA generó una consulta no permitida: {sql_limpio[:100]}"
        )

    # --------------------------------------------------------------------------
    # PASO 6: Ejecución de la consulta contra Supabase
    # --------------------------------------------------------------------------
    # Se recupera la URL de conexión desde las variables de entorno (nunca
    # hardcodeada). El uso del context manager `with` garantiza el cierre
    # automático de la conexión y del cursor, incluso si ocurre una excepción.
    #
    # Se utiliza la cadena de conexión con pooler (puerto 6543) para aprovechar
    # el connection pooling de Supabase y evitar agotar el límite de conexiones
    # de la capa gratuita.
    # --------------------------------------------------------------------------
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        raise HTTPException(status_code=500, detail="DATABASE_URL no configurada")

    try:
        with psycopg.connect(db_url) as conn:
            with conn.cursor() as cur:
                cur.execute(sql_limpio)

                # Se extraen dinámicamente los nombres de las columnas desde
                # el metadata del cursor, lo que permite construir respuestas
                # JSON genéricas sin conocer el esquema a priori.
                columnas = [desc[0] for desc in cur.description] if cur.description else []
                filas = cur.fetchall()

                # Conversión de tuplas a diccionarios para serialización JSON.
                resultados = [dict(zip(columnas, fila)) for fila in filas]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al ejecutar SQL: {str(e)}")

    # --------------------------------------------------------------------------
    # PASO 7: Respuesta estructurada al cliente
    # --------------------------------------------------------------------------
    # Se devuelve un JSON con trazabilidad completa: la pregunta original, el
    # SQL generado por la IA (auditoría), el conteo de filas y los datos. Esto
    # permite al usuario verificar la validez de la traducción Text-to-SQL.
    # --------------------------------------------------------------------------
    return {
        "pregunta": pregunta,
        "sql_generado": sql_limpio,
        "total_filas": len(resultados),
        "resultados": resultados,
    }