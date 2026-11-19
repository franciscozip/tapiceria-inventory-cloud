# Cuero Vivo

Cuero Vivo es un MVP para administrar la operación de un taller de
tapicería: empleados, materiales, inventario, proveedores y órdenes de
trabajo. Incluye un asistente de consultas operativas en lenguaje natural que
usa Ollama local y una conexión PostgreSQL de solo lectura.

> **Estado:** el código de aplicación, autenticación, CRUD principal y
> asistente están implementados. La creación del esquema completo de Supabase
> no está incluida en este repositorio; cada estudiante necesita obtener o
> preparar ese esquema antes de conectar una base propia.

## Funcionalidades

- Login con Supabase Auth y protección de rutas.
- Autorización por `usuario_sistema.rol_sistema`.
- Dashboard con métricas consultadas desde PostgreSQL.
- Administración de empleados: crear, editar y desactivar registros de
  `persona`/`empleado`. No crea cuentas Supabase Auth automáticamente.
- Materiales: listar, buscar, crear, editar, activar/desactivar y eliminar.
- Inventario: registrar, editar, eliminar, buscar y detectar bajo stock.
- Proveedores: registrar, editar, activar/desactivar, eliminar y asociar
  materiales.
- Órdenes de trabajo: listar, crear, editar, consultar detalle y administrar
  consumos/asignaciones básicas.
- Asistente Text-to-SQL restringido a vistas autorizadas.

### Roles

- `admin`: administración de empleados y módulos internos.
- `supervisor`: operación y supervisión de órdenes.
- `bodega`: materiales e inventario.
- `cliente`: rol reconocido por la base, sin acceso a los módulos internos.

`usuario_sistema.rol_sistema` es autorización de aplicación. No debe
confundirse con el catálogo ocupacional `rol` ni con `persona_rol`.

## Tecnologías y arquitectura

- React 18 + Vite 6 + TypeScript.
- FastAPI 0.115 + Python + Pydantic.
- Supabase Auth.
- PostgreSQL/Supabase mediante `psycopg`.
- Ollama local con `qwen2.5-coder:7b`.
- `pglast` para validar el SQL generado.

```mermaid
flowchart LR
  B[ navegador React/Vite ] --> A[ Supabase Auth ]
  B -->|Bearer access token| F[ FastAPI ]
  F -->|JWT + rol| P[(PostgreSQL operacional)]
  F -->|prompt| O[ Ollama local<br/>qwen2.5-coder:7b ]
  O --> F
  F -->|SQL AST validado<br/>solo SELECT| R[(ai_readonly<br/>vistas autorizadas)]
```

La conexión operacional (`DATABASE_URL`) es independiente de la conexión del
asistente (`AI_READ_ONLY_DATABASE_URL`). Nunca se debe usar la conexión de IA
para escrituras.

## Requisitos para Windows 10/11

Instala:

- Git.
- Node.js LTS y npm.
- Python 3.11 recomendado. El proyecto no fija una versión mínima en un
  archivo de toolchain; usa una versión compatible con las dependencias de
  `backend/requirements.txt`.
- Ollama para Windows.
- Una cuenta y proyecto propios de Supabase.

En Windows 10/11 con `winget`, puedes instalar las herramientas así:

```powershell
winget install --id Git.Git -e --source winget
winget install --id OpenJS.NodeJS.LTS -e --source winget
winget install --id Python.Python.3.11 -e --source winget
winget install --id Ollama.Ollama -e --source winget
```

Reabre PowerShell después de instalar para que se actualice `PATH`.

Comprueba las instalaciones:

```powershell
git --version
node --version
npm --version
python --version
ollama --version
```

## Instalación desde cero

### 1. Clonar

```powershell
git clone https://github.com/franciscozip/tapiceria-inventory-cloud.git
Set-Location .\tapiceria-inventory-cloud
```

### 2. Preparar el backend

```powershell
Set-Location .\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Si PowerShell bloquea la activación del entorno para el usuario actual:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Edita `backend/.env` con valores de tu propio proyecto. No compartas ese
archivo ni lo subas a Git.

### 3. Preparar el frontend

Abre otra PowerShell:

```powershell
Set-Location .\tapiceria-inventory-cloud\frontend
npm install
Copy-Item .env.example .env.local
```

Edita `frontend/.env.local` con la URL de tu proyecto Supabase, su clave
anónima y la URL local del backend.

### 4. Preparar Ollama

En otra PowerShell:

```powershell
ollama serve
ollama pull qwen2.5-coder:7b
ollama list
```

El backend llama exactamente a `http://localhost:11434/api/generate` con el
modelo `qwen2.5-coder:7b`.

## Variables de entorno

### Backend: `backend/.env`

| Variable | Uso | Sensibilidad |
|---|---|---|
| `DATABASE_URL` | Conexión PostgreSQL para autenticación, dashboard y CRUD | Privada |
| `SUPABASE_URL` | URL del proyecto; también se usa para JWKS e issuer JWT | Privada en backend |
| `SUPABASE_JWT_SECRET` | Solo para proyectos/tokens HS256 heredados | Secreto |
| `FRONTEND_URL` | Orígenes CORS, separados por comas | Configuración |
| `AI_READ_ONLY_DATABASE_URL` | Conexión restringida para Text-to-SQL | Privada |

Para ES256 o RS256, el backend obtiene las claves públicas desde:

```text
SUPABASE_URL/auth/v1/.well-known/jwks.json
```

No agregues `SUPABASE_SERVICE_ROLE_KEY` al backend para esta aplicación: no
lo utiliza el código actual. Nunca pongas una contraseña, JWT secret,
service-role key o URL privada de PostgreSQL en el frontend.

### Frontend: `frontend/.env.local`

| Variable | Uso | Sensibilidad |
|---|---|---|
| `VITE_SUPABASE_URL` | URL pública del proyecto Supabase | Pública |
| `VITE_SUPABASE_ANON_KEY` | Clave pública anónima para Supabase Auth | Pública, protegida por RLS |
| `VITE_API_URL` | URL base preferida de FastAPI | Pública |
| `VITE_API_BASE_URL` | URL base alternativa de FastAPI | Pública |

El cliente usa `VITE_API_URL` antes que `VITE_API_BASE_URL`; configura una sola
para evitar ambigüedad.

## Configuración de Supabase

El repositorio contiene documentación de relaciones y una migración propuesta,
pero **no contiene un script completo de creación del esquema, RLS, funciones,
roles ni datos demo**. Por eso no es correcto prometer una instalación de
Supabase completamente automática desde este repositorio.

Antes de ejecutar la aplicación con una base propia, el propietario del
esquema debe proporcionar o preparar:

1. Tablas operacionales, incluyendo `persona`, `usuario_sistema`, `empleado`,
   `proveedor`, `material`, `inventario`, `ordentrabajo`, sus catálogos y
   tablas de relaciones.
2. Relaciones y restricciones descritas en
   [`docs/database-schema.md`](docs/database-schema.md).
3. Las vistas autorizadas del asistente:
   `ai_text2sql.ai_v_stock_critico`, `ai_text2sql.ai_v_ordenes_activas` y
   `ai_text2sql.ai_v_consumo_por_orden`.
4. El rol PostgreSQL restringido para `AI_READ_ONLY_DATABASE_URL`, con
   permisos únicamente de lectura sobre esas vistas.
5. RLS y políticas apropiadas para el proyecto Supabase.
6. Un usuario Supabase Auth asociado a una fila activa en
   `usuario_sistema`, con `rol_sistema` adecuado.

La clave anónima del frontend no sustituye la configuración de roles ni
permite saltarse RLS. El access token de Supabase identifica al usuario; el
backend obtiene la autorización de `usuario_sistema`.

La migración
[`docs/migrations/20261119_inventory_movements.sql`](docs/migrations/20261119_inventory_movements.sql)
es únicamente una propuesta de trazabilidad. No se ejecuta automáticamente y
requiere revisión antes de aplicarse.

## Ejecutar la aplicación

### Backend

```powershell
Set-Location .\tapiceria-inventory-cloud\backend
.\venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

URLs:

- API: `http://localhost:8000`
- Salud: `http://localhost:8000/health`
- Swagger: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Frontend

```powershell
Set-Location .\tapiceria-inventory-cloud\frontend
npm run dev
```

Abre `http://localhost:5173`.

El frontend obtiene la sesión actual de Supabase y envía el access token como
`Authorization: Bearer ...` a FastAPI.

## API

El contrato completo se encuentra en [`docs/api-contract.md`](docs/api-contract.md).
Las rutas principales son:

- Públicas: `GET /`, `GET /health`.
- Auth: `GET /auth/me`.
- Admin: `/employees`.
- Operaciones: `/materials`, `/inventory`, `/suppliers`,
  `/work-orders`, `/dashboard/summary`.
- IA: `POST /api/text-to-sql`.

Todas las rutas protegidas requieren un Bearer token válido. Las rutas
administrativas requieren `admin`; las operaciones requieren un usuario interno
activo.

## Asistente Text-to-SQL

Flujo:

1. React envía una pregunta autenticada a `POST /api/text-to-sql`.
2. FastAPI solicita SQL a Ollama.
3. El backend elimina fences Markdown y analiza el SQL con `pglast`.
4. Solo permite `SELECT` sobre las vistas autorizadas.
5. Aplica timeout de 10 segundos y límite de 100 filas.
6. Ejecuta usando `AI_READ_ONLY_DATABASE_URL`.

Requiere que Ollama esté ejecutándose, que el modelo esté descargado, que la
conexión de solo lectura exista y que las vistas estén configuradas. No puede
insertar, actualizar, borrar ni ejecutar DDL.

## Pruebas y build

Backend, desde `backend` con el entorno virtual activo:

```powershell
python -m py_compile main.py sql_validator.py
python -m unittest discover -v
```

Frontend, desde `frontend`:

```powershell
npm run build
```

Las pruebas usan mocks y validaciones locales. No ejecutan mutaciones contra
Supabase. La verificación de login y CRUD sobre una base propia debe hacerse
manualmente con registros autorizados.

## Seguridad para publicación

- `.env`, `.env.local`, entornos virtuales, `node_modules`, `dist`, logs y
  cachés están excluidos por `.gitignore`.
- Los ejemplos contienen placeholders y no credenciales reales.
- Los secretos privados solo deben permanecer en `backend/.env`.
- No se debe subir ningún service-role key.
- No se debe otorgar escritura al rol de IA.
- No se deben desactivar autenticación, RLS o validación SQL para facilitar
  pruebas.
- Revisa `git diff` y `git status` antes de cada commit.

## Solución de problemas

### `401 Token inválido` o `403 Permiso insuficiente`

Confirma que el frontend apunta al mismo proyecto Supabase que `SUPABASE_URL`,
que el usuario tiene una sesión activa y que existe una fila activa en
`usuario_sistema` con el rol correcto.

### `503` en `/auth/me`

Revisa que el proceso se inició desde `backend`, que `backend/.env` existe y
que `DATABASE_URL` y la configuración JWT necesaria están disponibles. Reinicia
Uvicorn después de cambiar el archivo.

### Error de PostgreSQL

Verifica la URL de conexión de tu propio proyecto, el acceso de red y que las
tablas, vistas y permisos requeridos existan. No sustituyas la conexión de IA
por `DATABASE_URL`.

### Error del asistente

Comprueba `ollama list`, que `ollama serve` esté activo y que
`AI_READ_ONLY_DATABASE_URL` apunte al rol restringido. Un asistente no
configurado devuelve 503 intencionalmente.

### Conflicto de puertos

Usa otro puerto para Vite (`npm run dev -- --port 5174`) o para Uvicorn y
actualiza la variable correspondiente/CORS.

### Errores de dependencias

Recrea `backend/venv`, ejecuta `pip install -r requirements.txt`, elimina
`frontend/node_modules` solo si la instalación npm está dañada y vuelve a
ejecutar `npm install`. No borres archivos `.env`.

## Flujo de contribución

```powershell
git switch -c feature/nombre-del-cambio
# editar y probar
git diff
git status
git add README.md docs backend frontend
git commit -m "Describe el cambio"
git push -u origin feature/nombre-del-cambio
```

Abre un pull request y describe las pruebas ejecutadas. No se debe cambiar el
remote, reescribir historial, publicar secretos ni ejecutar migraciones
automáticamente.

## Limitaciones y mejoras futuras

- Obtener y documentar el esquema SQL completo, RLS, funciones y datos demo
  para permitir una instalación reproducible de Supabase.
- Verificar manualmente todos los flujos con una cuenta administradora propia.
- Mostrar historial de control de calidad en el detalle de las órdenes.
- Mejorar la edición visual de cada consumo y asignación.
- Aprobar e implementar la migración de movimientos con deducción atómica y
  trazabilidad.
- Añadir despliegue automatizado únicamente después de definir secretos y
  dominios del entorno de destino.

## Licencia y equipo

Proyecto académico de la asignatura Metodologías Ágiles de Desarrollo.
