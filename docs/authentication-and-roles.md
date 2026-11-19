# Authentication and Roles

The frontend uses Supabase Auth email/password sessions. Supabase access tokens are sent to FastAPI as Bearer tokens.

FastAPI validates the token and resolves `usuario_sistema.rol_sistema` from the database.

## Roles

- `admin`: employee management and all internal application modules.
- `supervisor`: operational modules and work-order supervision.
- `bodega`: inventory and material operations.

`public.rol` is an occupational role catalog, not an application authorization role.

Public registration is not implemented.
