# Database Schema

## Verified repository evidence

The repository contains no SQL migrations or complete schema export.

The live public schema context supplied for implementation identifies 19 physical tables:

`asignacionherramienta`, `controlcalidad`, `empleado`, `equipoherramienta`, `estadoorden`, `inventario`, `material`, `ordentrabajo`, `ordentrabajo_empleado`, `ordentrabajo_material`, `persona`, `persona_rol`, `producto`, `proveedor`, `proveedor_material`, `rol`, `tipomaterial`, `tipotapizado`, `usuario_sistema`.

It also identifies three views:

`v_consumo_por_orden`, `v_ordenes_activas`, `v_stock_critico`.

## Verified in source context

Known `usuario_sistema` fields include `id_usuario`, `id_persona`, `rol_sistema`, `activo`, `fecha_creacion`, and `ultimo_acceso`.

Known `persona` fields include `id_persona`, `cedula`, `nombre`, `apellido1`, `apellido2`, `telefono`, `email`, `created_at`, and `updated_at`.

Known `empleado` fields include `id_empleado`, `id_persona`, `puesto`, `fecha_ingreso`, `experiencia`, `estado`, `observaciones`, and `created_at`.

## Unresolved

Exact types, constraints, foreign keys, RLS policies and view definitions must be obtained from a reviewed schema export or database documentation. No live database modification was performed.

## Operational schema verified by read-only inspection

The following relationships and constraints were verified from live catalog metadata:

- `empleado.id_persona -> persona.id_persona`, with a unique person/employee relationship.
- `inventario.id_material -> material.id_material`.
- `material.id_tipo_material -> tipomaterial.id_tipo_material`.
- `ordentrabajo.id_cliente -> persona.id_persona`.
- `ordentrabajo.id_estado -> estadoorden.id_estado`.
- `ordentrabajo.id_tipo_tapizado -> tipotapizado.id_tipo_tapizado`.
- `ordentrabajo_empleado` is unique by `(id_orden, id_empleado)`.
- `ordentrabajo_material` is unique by `(id_orden, id_material)`.
- `proveedor.id_persona -> persona.id_persona` and has a unique person relationship.
- `proveedor_material` is unique by `(id_proveedor, id_material)`.
- `persona.cedula` is unique.
- `rol.nombre_rol` is unique.
- `usuario_sistema.rol_sistema` uses `tipo_usuario_sistema` with `admin`, `supervisor`, `bodega`, and `cliente`.

No inventory movement table or trigger was found. The existing `inventario.cantidad` model has no verified CHECK constraint preventing negative values, so backend validation currently rejects negative quantities. A migration remains necessary before atomic movement traceability can be introduced.
