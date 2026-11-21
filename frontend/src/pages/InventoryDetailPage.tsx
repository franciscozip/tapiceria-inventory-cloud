import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowRightLeft, Pencil } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import InventoryMovementDialog from "../components/InventoryMovementDialog";
import InventoryStatus from "../components/InventoryStatus";
import {
  INVENTORY_COLUMNS,
  formatInventoryDate,
  formatQuantity,
  MATERIAL_COLUMNS,
  MATERIAL_TYPE_COLUMNS,
  type InventoryMaterialRow,
  MOVEMENT_SELECT,
  type MaterialType,
  type InventoryMovement,
  type InventoryRecord,
  type InventoryRecordRow,
} from "../lib/inventory";
import { supabase } from "../lib/supabase";

export default function InventoryDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { role } = useAuth();
  const inventoryId = Number(id);
  const [item, setItem] = useState<InventoryRecord | null>(null);
  const [totalQuantity, setTotalQuantity] = useState<number | null>(null);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showMovement, setShowMovement] = useState(false);
  const canWrite = role === "admin" || role === "bodega";

  useEffect(() => {
    const state = location.state as { inventoryNotice?: unknown } | null;
    if (typeof state?.inventoryNotice === "string") setNotice(state.inventoryNotice);
  }, [location.state]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    if (!Number.isInteger(inventoryId) || inventoryId <= 0) {
      setError("El identificador del artículo no es válido.");
      setLoading(false);
      return;
    }

    try {
      const { data: inventoryData, error: inventoryError } = await client
        .from("inventario")
        .select(INVENTORY_COLUMNS)
        .eq("id_inventario", inventoryId)
        .maybeSingle();
      if (inventoryError) throw inventoryError;
      if (!inventoryData) {
        setError("No se encontró el artículo solicitado.");
        setItem(null);
        setTotalQuantity(null);
        setMovements([]);
        setLoading(false);
        return;
      }

      const baseRecord = inventoryData as InventoryRecordRow;
      const { data: materialData, error: materialError } = await client
        .from("material")
        .select(MATERIAL_COLUMNS)
        .eq("id_material", baseRecord.id_material)
        .maybeSingle();
      if (materialError) throw materialError;
      if (!materialData) throw new Error("No fue posible resolver el material asociado al artículo.");
      const [typeResponse, allInventoryResponse, movementResponse] = await Promise.all([
        client.from("tipomaterial")
          .select(MATERIAL_TYPE_COLUMNS)
          .eq("id_tipo_material", materialData.id_tipo_material)
          .maybeSingle(),
        client.from("inventario").select("cantidad").eq("id_material", baseRecord.id_material),
        client.from("movimiento_inventario")
          .select(MOVEMENT_SELECT)
          .eq("id_material", baseRecord.id_material)
          .order("fecha_movimiento", { ascending: false })
          .limit(20),
      ]);
      if (typeResponse.error) throw typeResponse.error;
      if (allInventoryResponse.error) throw allInventoryResponse.error;
      if (movementResponse.error) throw movementResponse.error;

      const material = materialData as InventoryMaterialRow;
      const record: InventoryRecord = {
        ...baseRecord,
        material: {
          ...material,
          tipomaterial: typeResponse.data as MaterialType | null,
        },
      };

      const rows = allInventoryResponse.data ?? [];
      setItem(record);
      setTotalQuantity(rows.reduce((sum, row) => sum + Number(row.cantidad ?? 0), 0));
      setMovements((movementResponse.data ?? []) as InventoryMovement[]);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar el detalle: ${caught.message}`
        : "No fue posible cargar el detalle. Comprueba la conexión o tus permisos.");
      setItem(null);
      setTotalQuantity(null);
      setMovements([]);
    } finally {
      setLoading(false);
    }
  }, [inventoryId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <section className="page-heading">
        <div><p>Inventario</p><h1>Detalle del artículo</h1></div>
        <div className="heading-actions">
          <Link className="secondary-button button-link" to="/admin/inventario">Volver</Link>
          {item && (
            <Link className="secondary-button button-link" to={`/admin/inventario/movimientos?material=${item.id_material}`}>
              <ArrowRightLeft size={17} /> Ver movimientos
            </Link>
          )}
          {canWrite && item && (
            <>
              <Link className="secondary-button button-link" to={`/admin/inventario/${item.id_inventario}/editar`}>
                <Pencil size={17} /> Editar
              </Link>
              <button className="primary-button compact" type="button" onClick={() => setShowMovement(true)}>Registrar movimiento</button>
            </>
          )}
        </div>
      </section>

      {notice && <div className="alert warning inventory-notice" role="status">{notice}<button className="inline-button" type="button" onClick={() => setNotice("")}>Cerrar</button></div>}
      {loading && <div className="panel inventory-state" role="status">Cargando detalle del artículo...</div>}
      {!loading && error && (
        <div className="panel inventory-state" role="alert">
          <p>{error}</p><button className="secondary-button" type="button" onClick={() => void load()}>Reintentar</button>
        </div>
      )}
      {!loading && !error && item && (
        <>
          <section className="card-grid inventory-metrics detail-metrics">
            <article className="feature-card"><p>Existencia total del material</p><h2>{formatQuantity(totalQuantity)}</h2><InventoryStatus quantity={totalQuantity ?? 0} minimum={item.material?.stock_minimo} /></article>
          </section>

          <section className="panel inventory-detail-panel">
            <h2>{item.material?.nombre ?? "Material"}</h2>
            <dl className="inventory-details">
              <div><dt>Tipo de material</dt><dd>{item.material?.tipomaterial?.nombre ?? "—"}</dd></div>
              <div><dt>Unidad de medida</dt><dd>{item.material?.unidad_medida ?? "—"}</dd></div>
              <div><dt>Nivel mínimo</dt><dd>{formatQuantity(item.material?.stock_minimo)}</dd></div>
              <div><dt>Cantidad de este registro</dt><dd>{formatQuantity(item.cantidad)}</dd></div>
              <div><dt>Ubicación</dt><dd>{item.ubicacion || "—"}</dd></div>
              <div><dt>Lote</dt><dd>{item.lote || "—"}</dd></div>
              <div><dt>Estado del registro</dt><dd>{item.estado || "—"}</dd></div>
              <div><dt>Fecha de entrada</dt><dd>{formatInventoryDate(item.fecha_entrada)}</dd></div>
              <div><dt>Fecha de salida</dt><dd>{formatInventoryDate(item.fecha_salida)}</dd></div>
              <div className="detail-wide"><dt>Observaciones</dt><dd>{item.observaciones || "—"}</dd></div>
            </dl>
          </section>

          <section className="dashboard-section">
            <div className="section-heading"><h2>Últimos movimientos</h2><span className="muted">Máximo 20 registros</span></div>
            {movements.length === 0
              ? <div className="panel empty-state"><h3>Sin movimientos</h3><p>Este artículo todavía no tiene movimientos registrados.</p></div>
              : (
                <div className="panel table-wrap">
                  <table>
                    <thead><tr><th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Cantidad</th><th scope="col">Motivo</th></tr></thead>
                    <tbody>{movements.map((movement) => (
                      <tr key={movement.id_movimiento}>
                        <td>{formatInventoryDate(movement.fecha_movimiento)}</td>
                        <td>{movement.tipo_movimiento}</td>
                        <td>{formatQuantity(movement.cantidad)}</td>
                        <td>{movement.motivo || "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
          </section>
          <InventoryMovementDialog
            open={showMovement}
            initialInventoryId={item.id_inventario}
            onClose={() => setShowMovement(false)}
            onSaved={() => { void load(); }}
          />
        </>
      )}
    </div>
  );
}
