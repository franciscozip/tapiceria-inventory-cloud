# Estado de implementación

## Implementado

- Login y sesión con Supabase Auth.
- Validación de JWT y autorización por rol.
- Dashboard con métricas reales.
- Navegación de Home, empleados, materiales, inventario, proveedores, órdenes
  y asistente IA.
- CRUD de materiales, inventario y proveedores.
- Relaciones proveedor-material.
- Creación, edición, consulta y relaciones básicas de órdenes de trabajo.
- Creación, edición y desactivación de empleados sin crear cuentas Auth.
- Asistente Text-to-SQL con Ollama, pglast, vistas autorizadas, timeout y
  conexión de solo lectura.
- Pruebas backend y build TypeScript/Vite.

## Pendiente o limitado

- Verificación manual con una sesión real de administrador.
- Historial de control de calidad todavía no se muestra en el detalle de orden.
- Edición visual de cada fila de consumo/asignación requiere una mejora de UX.
- No existe todavía trazabilidad de movimientos de inventario ejecutada.
- El repositorio no contiene scripts completos para crear el esquema Supabase;
  se requiere obtenerlos del propietario de la base de datos.
- No se crea automáticamente una cuenta Supabase Auth al registrar empleados.
