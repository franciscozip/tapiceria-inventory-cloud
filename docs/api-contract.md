# Contrato de API

La API se ejecuta por defecto en `http://localhost:8000`. Los endpoints
protegidos requieren `Authorization: Bearer <supabase_access_token>`.
`/docs` y `/redoc` exponen la documentación OpenAPI generada por FastAPI.

## Públicos

- `GET /`
- `GET /health`

## Autenticación

- `GET /auth/me` — usuario autenticado; resuelve el rol desde
  `usuario_sistema.rol_sistema`.

## Solo administradores

- `GET /employees`
- `POST /employees`
- `PATCH /employees/{employee_id}`
- `POST /employees/{employee_id}/deactivate`

La creación de empleados crea registros en `persona` y `empleado`, pero no
crea cuentas de Supabase Auth.

## Operaciones internas

Requieren un usuario activo con rol `admin`, `supervisor` o `bodega`:

- `GET /catalogs/material-types`
- `GET /materials`
- `POST /materials`
- `PATCH /materials/{material_id}`
- `DELETE /materials/{material_id}`
- `GET /inventory`
- `POST /inventory`
- `PATCH /inventory/{inventory_id}`
- `DELETE /inventory/{inventory_id}`
- `GET /suppliers`
- `POST /suppliers`
- `PATCH /suppliers/{supplier_id}`
- `DELETE /suppliers/{supplier_id}`
- `GET /suppliers/{supplier_id}/materials`
- `POST /suppliers/{supplier_id}/materials`
- `GET /catalogs/work-orders`
- `GET /work-orders`
- `GET /work-orders/{order_id}`
- `POST /work-orders`
- `PATCH /work-orders/{order_id}`
- `DELETE /work-orders/{order_id}`
- `POST /work-orders/{order_id}/materials`
- `PATCH /work-orders/{order_id}/materials/{material_record_id}`
- `POST /work-orders/{order_id}/employees`
- `PATCH /work-orders/{order_id}/employees/{employee_record_id}`
- `GET /dashboard/summary`

## Asistente IA

- `POST /api/text-to-sql` — usuario interno autenticado. Ollama genera la
  consulta, pero el backend solo permite `SELECT` sobre las vistas autorizadas
  y ejecuta la consulta con `AI_READ_ONLY_DATABASE_URL`.
