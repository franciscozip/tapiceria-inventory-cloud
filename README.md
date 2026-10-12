# 🪑 Gestor de Inventario - Tapicería Cuero Vivo

Sistema de gestión operativa **cloud-native** para taller de tapicería de cuero, con módulo de **IA Text-to-SQL** que permite consultar la base de datos usando lenguaje natural.

![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-316192?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📖 Tabla de Contenidos

1. [Descripción del Proyecto](#-descripción-del-proyecto)
2. [Arquitectura](#-arquitectura)
3. [Stack Tecnológico](#-stack-tecnológico)
4. [Estructura del Repositorio](#-estructura-del-repositorio)
5. [Guía de Instalación](#-guía-de-instalación)
6. [Cómo Ejecutar el Backend](#-cómo-ejecutar-el-backend)
7. [Cómo Probar el Módulo de IA](#-cómo-probar-el-módulo-de-ia)
8. [Workflow de Trabajo en Equipo](#-workflow-de-trabajo-en-equipo)
9. [Convenciones de Código](#-convenciones-de-código)
10. [Problemas Comunes](#-problemas-comunes)
11. [Equipo](#-equipo)

---

## 🎯 Descripción del Proyecto

**Tapicería Cuero Vivo** es una PyME dedicada a la fabricación y restauración de muebles tapizados en cuero (sofás, sillones, cabeceras, sillas). Actualmente gestiona su operación con **hojas de cálculo dispersas**, lo que genera:

- Pérdida de trazabilidad en las órdenes de trabajo.
- Descontrol del inventario de materiales.
- Asignación empírica de tareas sin datos.
- Sin historial de control de calidad.

**Este proyecto** centraliza toda la información operativa en una base de datos relacional PostgreSQL, con una API REST moderna y un módulo de IA que permite hacer consultas en lenguaje natural.

### ✨ Características Principales

- ✅ **Arquitectura 100% gratuita** (costo operativo: $0 USD/mes).
- ✅ **Sin tarjeta de crédito** requerida para ningún servicio.
- ✅ **IA Text-to-SQL local** (Ollama + Qwen2.5-Coder en GPU).
- ✅ **Seguridad DevSecOps** (RLS en Supabase + validación SELECT).
- ✅ **Normalización 3NF** con 19 tablas y 27 políticas RLS.

---

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                      ARQUITECTURA DEL SISTEMA                    │
│                                                                  │
│   [Usuario] ──→ [Frontend React]  ──→  [GitHub Pages]          │
│                       │                                          │
│                       ▼                                          │
│              [Backend FastAPI]  ──→  [Render.com]               │
│                       │                                          │
│                       ▼                                          │
│              [Supabase PostgreSQL]  ←──  [Ollama + Qwen2.5]     │
│                       ▲                          ▲               │
│                       │                          │               │
│                  [Cloudflare Tunnel] ────────────┘               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

| Capa | Tecnología | Hosting |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TailwindCSS | GitHub Pages |
| **Backend** | FastAPI + Python 3.12 | Render.com (Free) |
| **Base de Datos** | PostgreSQL 15 | Supabase (Free) |
| **IA/LLM** | Ollama + Qwen2.5-Coder-7B | Laptop local (GPU RTX 5070 Ti) |
| **Túnel** | Cloudflare Tunnel | Cloudflare (Free) |
| **CI/CD** | GitHub Actions + Gitleaks + pip-audit + OWASP ZAP | GitHub |

---

## 🛠️ Stack Tecnológico

### Backend
- **Python 3.12.8** (NO 3.14, por incompatibilidad con pydantic-core)
- **FastAPI 0.115** - Framework web asíncrono
- **Uvicorn 0.32** - Servidor ASGI
- **psycopg 3.2** - Driver PostgreSQL moderno
- **httpx 0.27** - Cliente HTTP para comunicarse con Ollama
- **python-dotenv 1.0** - Manejo seguro de variables de entorno
- **Pydantic 2.9** - Validación de datos

### Base de Datos
- **PostgreSQL 15** (gestionado por Supabase)
- **19 tablas** normalizadas hasta 3NF
- **27 políticas RLS** (Row Level Security)
- **3 vistas** con `security_invoker` para el dashboard
- **3 funciones helper** (get_user_role, es_admin, es_staff)
- **1 trigger** de auto-registro de usuarios

### IA
- **Ollama** - Servidor local de modelos
- **Qwen2.5-Coder-7B** - Modelo especializado en generación de SQL
- **GPU RTX 5070 Ti** (12 GB VRAM) - Inferencia local a 50-80 tokens/seg

---

## 📂 Estructura del Repositorio

```
tapiceria-inventory-cloud/
│
├── backend/                          # 🐍 API REST en FastAPI
│   ├── main.py                       # Punto de entrada + endpoints
│   ├── requirements.txt              # Dependencias de Python
│   ├── .env                          # Variables de entorno (NO se sube a Git)
│   └── venv/                         # Entorno virtual (NO se sube a Git)
│
├── frontend/                         # ⚛️ SPA React (en desarrollo)
│   └── (pendiente)
│
├── docs/                             # 📄 Documentación
│   ├── architecture.png              # Diagrama de arquitectura
│   ├── esquema_bd.sql                # Script completo de la BD
│   └── troubleshooting.md            # Soluciones a problemas comunes
│
├── .github/                          # 🔧 Configuración de GitHub
│   └── workflows/                    # Pipelines de CI/CD
│
├── .gitignore                        # Archivos que Git debe ignorar
├── README.md                         # Este archivo
└── LICENSE                           # Licencia MIT
```

---

## ⚙️ Guía de Instalación

### 📋 Prerrequisitos

Antes de empezar, cada integrante debe tener instalado:

| Herramienta | Versión | Enlace de descarga |
| :--- | :--- | :--- |
| **Python** | **3.12.8** ⚠️ (NO 3.14) | [python.org](https://www.python.org/downloads/release/python-3128/) |
| **Git** | Cualquiera reciente | [git-scm.com](https://git-scm.com/downloads) |
| **VS Code** | Cualquiera reciente | [code.visualstudio.com](https://code.visualstudio.com/) |
| **Ollama** | Última versión | [ollama.com](https://ollama.com/download) |

### 🚨 CRÍTICO: Usar Python 3.12, NO 3.14

Python 3.14 es demasiado nuevo. Algunas librerías (como `pydantic-core`) aún no lo soportan. **Debes instalar Python 3.12.8.**

Al instalar Python 3.12, marca la casilla **"Add python.exe to PATH"** ✅.

### 🔽 Paso 1: Clonar el repositorio

```bash
git clone https://github.com/franciscozip/tapiceria-inventory-cloud.git
cd tapiceria-inventory-cloud
```

### 🔽 Paso 2: Instalar Ollama y descargar el modelo

1. Descarga e instala Ollama desde [ollama.com](https://ollama.com/download).
2. Abre una terminal y descarga el modelo (~4.7 GB):
   ```bash
   ollama pull qwen2.5-coder:7b
   ```
3. Verifica que se instaló:
   ```bash
   ollama list
   ```

### 🔽 Paso 3: Configurar el backend

```bash
# Navegar a la carpeta del backend
cd backend

# Crear entorno virtual con Python 3.12
py -3.12 -m venv venv

# Activar el entorno virtual (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Si da error de "execution policy", ejecutar una vez:
# Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Instalar dependencias
pip install -r requirements.txt
```

### 🔽 Paso 4: Crear el archivo `.env`

En la carpeta `backend/`, crea un archivo llamado `.env` con este contenido:

```
DATABASE_URL="postgresql://postgres.TU_PROJECT_REF:TU_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
```

⚠️ **Pide la URL real de Supabase al líder del proyecto (Francisco).** Nunca la subas a GitHub.

---

## 🚀 Cómo Ejecutar el Backend

### Terminal 1: Servidor de Ollama

```bash
ollama serve
```

Déjalo abierto. Esta terminal se encarga del modelo de IA.

### Terminal 2: Servidor FastAPI

```bash
# Activar el venv (si no está activado)
cd backend
.\venv\Scripts\Activate.ps1

# Iniciar el servidor
uvicorn main:app --reload
```

Deberías ver:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### 🌐 Verificar que funciona

Abre tu navegador en:
- **Documentación interactiva:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Health check:** [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

---

## 🤖 Cómo Probar el Módulo de IA

### Opción 1: Desde Swagger UI (más fácil)

1. Abre [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).
2. Haz clic en `POST /api/text-to-sql`.
3. Clic en **"Try it out"**.
4. Pega este JSON:
   ```json
   {"pregunta": "¿Qué categorías de materiales hay?"}
   ```
5. Clic en **"Execute"**.
6. Verás la respuesta con el SQL generado y los resultados.

### Opción 2: Desde PowerShell

```powershell
$body = @{ pregunta = "¿Qué categorías de materiales hay?" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/text-to-sql" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body | ConvertTo-Json -Depth 10
```

### Ejemplos de preguntas

| Pregunta | Tabla consultada |
| :--- | :--- |
| ¿Qué categorías de materiales hay? | TipoMaterial |
| Muéstrame todos los roles del taller | Rol |
| ¿Cuáles son los tipos de tapizado? | TipoTapizado |
| ¿Qué estados puede tener una orden? | EstadoOrden |
| Lista los materiales ordenados alfabéticamente | TipoMaterial (ORDER BY) |
| ¿Cuántos roles hay en total? | Rol (COUNT) |

---

## 👥 Workflow de Trabajo en Equipo

### 🔀 Regla de Oro

> **SIEMPRE hacer `git pull` antes de trabajar. SIEMPRE hacer `git push` al terminar.**

### 📅 Flujo Diario

**Al empezar el día:**

```bash
git pull --rebase origin main
```

**Durante el día (cada vez que termines un cambio):**

```bash
git add .
git commit -m "feat: descripcion corta del cambio"
git push origin main
```

### 📝 Convención de Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

| Prefijo | Uso |
| :--- | :--- |
| `feat:` | Nueva funcionalidad |
| `fix:` | Corrección de bug |
| `docs:` | Cambios en documentación |
| `style:` | Formato sin cambios de lógica |
| `refactor:` | Reestructurar código |
| `test:` | Añadir o modificar tests |
| `chore:` | Tareas de mantenimiento |

**Ejemplos:**
```bash
git commit -m "feat: agregar endpoint de inventario"
git commit -m "fix: corregir conexion a Supabase"
git commit -m "docs: actualizar README con guia de instalacion"
```

### 🚨 Si te da error al hacer `git push`

Es porque alguien más subió cambios antes que tú. Solución:

```bash
git pull --rebase origin main
git push origin main
```

### ⚠️ Si hay conflictos

Cuando dos personas modifican la misma línea:

1. Abre el archivo conflictivo en VS Code.
2. Busca las marcas:
   ```
   <<<<<<< HEAD
   (tu código)
   =======
   (código del compañero)
   >>>>>>> origin/main
   ```
3. Decide qué versión queda. Borra las marcas.
4. Guarda el archivo.
5. Ejecuta:
   ```bash
   git add archivo_conflictivo.py
   git rebase --continue
   git push origin main
   ```

---

## 📐 Convenciones de Código

### Backend (Python)

- **Estilo:** PEP 8 (usa `black` para formatear).
- **Longitud de línea:** Máximo 100 caracteres.
- **Docstrings:** OBLIGATORIOS en todas las funciones (estilo Google).
- **Nombres:** `snake_case` para variables y funciones.
- **Idioma:** Inglés para el código, español para comentarios y docstrings.

### Base de Datos

- **Tablas:** `PascalCase` (ej. `OrdenTrabajo`).
- **Columnas:** `snake_case` (ej. `fecha_creacion`).
- **PKs:** `id_[nombre_tabla]`.
- **FKs:** `id_[tabla_referenciada]`.

### Commits

- Mensajes en **español**.
- Empiezan con el prefijo (`feat:`, `fix:`, etc.).
- Máximo 72 caracteres en la primera línea.
- Descripción en imperativo: *"agregar"*, no *"agregué"*.

---

## 🩺 Problemas Comunes

### ❌ "ModuleNotFoundError: No module named 'fastapi'"

**Causa:** No activaste el entorno virtual.

**Solución:**
```bash
cd backend
.\venv\Scripts\Activate.ps1
```

### ❌ "error: the configured Python interpreter version (3.14) is newer than PyO3's maximum supported version (3.13)"

**Causa:** Instalaste Python 3.14 en lugar de 3.12.

**Solución:** Desinstala Python 3.14, instala Python 3.12.8, borra el `venv`, y créalo de nuevo con `py -3.12 -m venv venv`.

### ❌ "DATABASE_URL no configurada"

**Causa:** El archivo `.env` no existe en `backend/`, o está mal formado.

**Solución:**
1. Verifica que exista: `Get-Content backend\.env`
2. Debe empezar con `DATABASE_URL="postgresql://...`
3. Debe tener comillas dobles alrededor de la URL.
4. Reinicia uvicorn (`Ctrl+C` → `uvicorn main:app --reload`).

### ❌ "failed to resolve host 'db.xxx.supabase.co'"

**Causa:** La URL apunta al host directo de Supabase (IPv6), no al pooler.

**Solución:** La URL debe contener `pooler.supabase.com` y terminar en `:6543`.

### ❌ "La IA generó una consulta no permitida"

**Causa:** El LLM generó un SQL que no empieza con SELECT.

**Solución:** Reformula la pregunta para que sea más explícita. Ejemplo: *"usando la tabla TipoMaterial, ¿qué categorías hay?"*

### ❌ El LLM tarda más de 30 segundos

**Causa:** El modelo se está cargando en VRAM por primera vez (cold start).

**Solución:** Es normal. Las siguientes consultas serán rápidas (~2-3 segundos).

---

## 👨‍💻 Equipo

| Integrante | Rol | Responsabilidades |
| :--- | :--- | :--- |
| **Francisco Aguilar** | Product Owner / Líder Técnico | Arquitectura, IA, seguridad, infraestructura |
| **Esteban Araya** | Scrum Master | Gestión ágil, ceremonias, CI/CD |
| **Juan Murillo** | Facilitador | Backend, testing, QA |
| **Joseph Abrahams** | Dev Team | Base de datos, backend |
| **Axel Mejia** | Dev Team | Frontend, UX/UI |

**Curso:** Metodologías Ágiles de Desarrollo (16-0629)
**Profesor:** Julio Sanchez Lobo
**Universidad:** ULACIT - Bachillerato en Ingeniería Informática

---

## 📄 Licencia

Este proyecto está bajo la licencia **MIT**. Ver el archivo [LICENSE](LICENSE) para más detalles.

---

## 🙏 Referencias

- [Documentación de FastAPI](https://fastapi.tiangolo.com/)
- [Documentación de Supabase](https://supabase.com/docs)
- [Documentación de Ollama](https://ollama.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

**Última actualización:** Octubre 2026
