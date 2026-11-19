# Arquitectura de seguridad

## Controles implementados

- Supabase Auth entrega el access token al frontend.
- FastAPI valida firma, algoritmo, issuer y audience del JWT.
- `usuario_sistema.rol_sistema` determina el rol de aplicación; no se confunde
  con el catálogo ocupacional `rol` ni con `persona_rol`.
- Rutas administrativas exigen `admin`; las operaciones internas exigen un
  usuario activo con rol interno.
- Las escrituras operacionales usan `DATABASE_URL`.
- Text-to-SQL usa una conexión separada `AI_READ_ONLY_DATABASE_URL`.
- Las consultas generadas se validan con AST, se limitan a vistas autorizadas,
  solo aceptan `SELECT`, tienen límite de 100 filas y timeout de 10 segundos.
- CORS se limita a los orígenes definidos en `FRONTEND_URL`.
- Las credenciales se cargan desde `backend/.env`, excluido por `.gitignore`.

## Configuración de JWT

Para ES256 o RS256 se obtienen las claves públicas desde el JWKS de Supabase.
HS256 usa `SUPABASE_JWT_SECRET` únicamente cuando el encabezado del token
declara HS256. Un token inválido produce 401; la falta de configuración
necesaria produce 503.

## Límites

El repositorio no incluye un volcado completo del esquema ni políticas RLS
ejecutables. Cada estudiante debe configurar su propio proyecto Supabase y
verificar sus políticas antes de usar datos reales. La migración de
movimientos de inventario es propuesta y no debe ejecutarse sin revisión.
