import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bot, ClipboardList, Package } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { supabase } from "../lib/supabase";

type Summary = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getField(record: Record<string, unknown>, names: string[]) {
  for (const name of names) {
    if (record[name] !== undefined && record[name] !== null) return record[name];
  }
  return undefined;
}

function formatMetric(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? value : "—";
}

function displayDate(value: unknown) {
  if (typeof value !== "string") return "Fecha no disponible";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("es");
}

function getOrderStates(summary: Summary) {
  const raw = getField(summary, ["ordenes_por_estado", "orders_by_status"]);
  if (Array.isArray(raw)) {
    return raw.filter(isRecord).map((item) => ({
      name: getField(item, ["estado", "nombre_estado", "nombre"]),
      count: getField(item, ["cantidad", "total", "count"]),
    }));
  }
  if (isRecord(raw)) {
    return Object.entries(raw).map(([name, count]) => ({ name, count }));
  }
  return [];
}

function MetricCard({
  title,
  value,
  to,
  children,
}: {
  title: string;
  value?: unknown;
  to?: string;
  children?: ReactNode;
}) {
  const content = (
    <>
      <h2>{value === undefined ? "—" : formatMetric(value)}</h2>
      <p>{title}</p>
      {children}
    </>
  );
  return to
    ? <Link className="feature-card metric-card" to={to}>{content}</Link>
    : <article className="feature-card metric-card">{content}</article>;
}

export default function DashboardPage() {
  const { role } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!supabase) {
      setError("La conexión con los datos no está configurada.");
      setLoading(false);
      return;
    }

    try {
      const { data, error: requestError } = await supabase.rpc("resumen_dashboard");
      if (requestError) {
        setError("No fue posible cargar el resumen. Comprueba la conexión o tus permisos e inténtalo de nuevo.");
        setSummary(null);
        setLoading(false);
        return;
      }

      const result = Array.isArray(data) ? data[0] : data;
      setSummary(isRecord(result) ? result : {});
      setLoading(false);
    } catch {
      setError("No fue posible cargar el resumen. Comprueba la conexión o tus permisos e inténtalo de nuevo.");
      setSummary(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const canSeeInventory = role === "admin" || role === "bodega";
  const canSeeOrders = role === "admin" || role === "supervisor";
  const canSeeRequests = canSeeOrders;
  const canSeeAssistant = role === "admin";
  const orderStates = summary ? getOrderStates(summary) : [];
  const activityRaw = summary && getField(summary, ["actividad_reciente", "actividad", "recent_activity"]);
  const activity = Array.isArray(activityRaw) ? activityRaw.filter(isRecord) : [];
  const isDemo = summary && getField(summary, ["es_demo", "demo", "is_demo"]) === true;

  return (
    <div>
      <section className="page-heading">
        <div><p>Panel principal</p><h1>Resumen del taller</h1></div>
        {isDemo && <span className="demo-badge">Datos de demostración</span>}
      </section>

      {loading && <div className="panel state-message" role="status">Cargando resumen...</div>}
      {!loading && error && (
        <div className="panel state-message" role="alert">
          <p>{error}</p>
          <button className="secondary-button" type="button" onClick={() => void loadSummary()}>Reintentar</button>
        </div>
      )}

      {!loading && !error && summary && (
        <>
          <section className="card-grid metric-grid dashboard-metrics" aria-label="Indicadores">
            <MetricCard
              title="Total de materiales"
              value={getField(summary, ["total_materiales", "materiales_total", "totalMaterials"])}
              to={canSeeInventory ? "/admin/inventario" : undefined}
            />
            <MetricCard
              title="Materiales con existencias bajas"
              value={getField(summary, ["materiales_stock_bajo", "materiales_con_existencias_bajas", "low_stock_materials"])}
              to={canSeeInventory ? "/admin/inventario" : undefined}
            />
            <MetricCard
              title="Órdenes por estado"
              to={canSeeOrders ? "/admin/ordenes" : undefined}
            >
              {orderStates.length > 0
                ? <ul className="metric-list">{orderStates.map((item, index) => (
                  <li key={`${String(item.name)}-${index}`}>
                    <span>{typeof item.name === "string" ? item.name : "Estado"}</span>
                    <strong>{formatMetric(item.count)}</strong>
                  </li>
                ))}</ul>
                : <span className="metric-detail">Sin datos de estados disponibles</span>}
            </MetricCard>
            <MetricCard
              title="Solicitudes de cotización nuevas"
              value={getField(summary, ["solicitudes_nuevas", "solicitudes_cotizacion_nuevas", "new_quote_requests"])}
              to={canSeeRequests ? "/admin/solicitudes-cotizacion" : undefined}
            />
          </section>

          <section className="dashboard-section">
            <div className="section-heading"><h2>Actividad reciente</h2></div>
            {activity.length === 0
              ? <div className="panel empty-state"><h3>Sin actividad reciente</h3><p>No hay movimientos para mostrar.</p></div>
              : (
                <div className="panel table-wrap">
                  <table>
                    <thead><tr><th scope="col">Orden</th><th scope="col">Estado nuevo</th><th scope="col">Fecha</th></tr></thead>
                    <tbody>{activity.map((item, index) => (
                      <tr key={`${String(getField(item, ["codigo_orden", "codigo"]))}-${index}`}>
                        <td>{formatMetric(getField(item, ["codigo_orden", "codigo"]))}</td>
                        <td>{formatMetric(getField(item, ["estado_nuevo", "nombre_estado_nuevo", "estado"]))}</td>
                        <td>{displayDate(getField(item, ["fecha_cambio", "fecha", "created_at"]))}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
          </section>

          <section className="dashboard-section">
            <div className="section-heading"><h2>Accesos rápidos</h2></div>
            <div className="card-grid quick-links">
              {canSeeInventory && <Link className="feature-card" to="/admin/inventario"><Package size={22} /><h3>Ver inventario</h3><p>Consultar existencias y materiales.</p></Link>}
              {canSeeOrders && <Link className="feature-card" to="/admin/ordenes"><ClipboardList size={22} /><h3>Ver órdenes</h3><p>Consultar las órdenes de trabajo.</p></Link>}
              {canSeeAssistant && <Link className="feature-card" to="/admin/asistente"><Bot size={22} /><h3>Abrir asistente</h3><p>Acceder al asistente interno.</p></Link>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
