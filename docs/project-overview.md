# Cuero Vivo — resumen del proyecto

Cuero Vivo es una aplicación React/FastAPI para administrar materiales,
inventario, proveedores, empleados y órdenes de trabajo de un taller de
tapicería.

## Arquitectura actual

```text
React/Vite + Supabase Auth
          │ access token Bearer
          ▼
FastAPI ───────────────► PostgreSQL operacional (DATABASE_URL)
   │
   └── Ollama/Qwen2.5-Coder ─► SQL validado ─► vistas ai_text2sql
                                      │
                                      └── conexión AI_READ_ONLY_DATABASE_URL
```

El backend verifica el JWT, consulta el rol de aplicación en
`usuario_sistema` y protege los endpoints según `rol_sistema`.

## Estado

La autenticación, el dashboard, las operaciones CRUD principales y el
asistente Text-to-SQL están implementados. La trazabilidad de movimientos de
inventario permanece como una migración propuesta y no ejecutada.
