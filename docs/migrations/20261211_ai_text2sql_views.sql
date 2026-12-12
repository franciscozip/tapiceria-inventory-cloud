-- REVIEW ONLY: this migration has not been executed.
--
-- The operational project currently has no ai_text2sql schema or allowlisted
-- views. The source tables have RLS enabled, with policies targeting the
-- authenticated role. The AI login role referenced by the application is not
-- present in this project.
--
-- These views use security_invoker so their queries continue to respect the
-- caller's table privileges and RLS policies. Do not apply until the dedicated
-- read-only role, its required source-table access, and RLS behavior have been
-- reviewed and approved. This file intentionally creates no role, grants, or
-- RLS policies.

CREATE SCHEMA IF NOT EXISTS ai_text2sql;

CREATE OR REPLACE VIEW ai_text2sql.ai_v_stock_critico
WITH (security_invoker = true)
AS
SELECT
    m.id_material,
    m.nombre AS material,
    tm.nombre AS tipo,
    COALESCE(SUM(i.cantidad), 0)::double precision AS stock_total,
    m.unidad_medida
FROM public.material AS m
JOIN public.tipomaterial AS tm
    ON tm.id_tipo_material = m.id_tipo_material
LEFT JOIN public.inventario AS i
    ON i.id_material = m.id_material
   AND LOWER(COALESCE(i.estado, '')) = 'disponible'
WHERE LOWER(m.estado) = 'activo'
GROUP BY
    m.id_material,
    m.nombre,
    tm.nombre,
    m.stock_minimo,
    m.unidad_medida
HAVING COALESCE(SUM(i.cantidad), 0) <= m.stock_minimo;

CREATE OR REPLACE VIEW ai_text2sql.ai_v_ordenes_activas
WITH (security_invoker = true)
AS
SELECT
    o.id_orden,
    o.descripcion,
    o.fecha_creacion,
    o.fecha_fin_estimada,
    e.nombre AS estado,
    t.nombre AS tipo_tapizado,
    o.prioridad
FROM public.ordentrabajo AS o
JOIN public.estadoorden AS e
    ON e.id_estado = o.id_estado
JOIN public.tipotapizado AS t
    ON t.id_tipo_tapizado = o.id_tipo_tapizado
WHERE LOWER(e.nombre) NOT IN ('finalizada', 'cancelada');

CREATE OR REPLACE VIEW ai_text2sql.ai_v_consumo_por_orden
WITH (security_invoker = true)
AS
SELECT
    otm.id_orden,
    m.nombre AS material,
    otm.cantidad_consumida::double precision AS cantidad_consumida,
    m.unidad_medida
FROM public.ordentrabajo_material AS otm
JOIN public.material AS m
    ON m.id_material = otm.id_material;
