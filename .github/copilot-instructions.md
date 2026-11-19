# Copilot Instructions

- Preserve existing application architecture.
- Do not create public registration.
- Do not expose or modify secret values.
- Do not modify live database policies or execute live schema changes.
- Do not confuse `usuario_sistema.rol_sistema` with `public.rol`.
- Keep Text-to-SQL disabled until read-only access and allowlists are verified.
- Keep employee mutation operations protected by the `admin` role.
