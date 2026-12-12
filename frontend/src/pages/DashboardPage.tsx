import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, Bot,
  ClipboardList, FileText, Layers, LoaderCircle, Package, Truck, Users,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api";
import { supabase } from "../lib/supabase";

type Summary = Record<string, unknown>;
type OrderState = { name: string; count: unknown };
type StatusTone = "complete" | "pending" | "active" | "danger" | "neutral";
type MetricTone = "leather" | "amber" | "green" | "terracotta";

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
  if (typeof value === "number") return Number.isFinite(value) ? value : "—";
  return typeof value === "string" && value.trim() ? value : "—";
}

function getNumericCount(value: unknown) {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim()
      ? Number(value)
      : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function displayDate(value: unknown) {
  if (typeof value !== "string") return "Fecha no disponible";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("es");
}

function getOrderStates(summary: Summary): OrderState[] {
  const raw = getField(summary, ["ordenes_por_estado", "orders_by_status"]);
  const entries = Array.isArray(raw)
    ? raw.filter(isRecord).map((item) => ({
      name: getField(item, ["estado", "nombre_estado", "nombre"]),
      count: getField(item, ["cantidad", "total", "count"]),
    }))
    : isRecord(raw)
      ? Object.entries(raw).map(([name, count]) => ({ name, count }))
      : [];

  return entries.map(({ name, count }) => ({
    name: typeof name === "string" && name.trim() ? name.trim() : "Estado",
    count,
  }));
}

function getStatusTone(label: string): StatusTone {
  const normalized = label.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/cancel|anulad|rechaz/.test(normalized)) return "danger";
  if (/complet|entreg|cerrad|finaliz/.test(normalized)) return "complete";
  if (/pendient|espera|revision/.test(normalized)) return "pending";
  if (/proceso|producc|activo|iniciad/.test(normalized)) return "active";
  return "neutral";
}

function getOrderDistribution(states: OrderState[]) {
  const counts = states.flatMap((state) => {
    const count = getNumericCount(state.count);
    return count === null ? [] : [{ ...state, count, tone: getStatusTone(state.name) }];
  });
  const total = counts.reduce((sum, state) => sum + state.count, 0);

  return {
    total,
    states: total > 0
      ? counts.map((state) => ({ ...state, share: (state.count / total) * 100 }))
      : [],
  };
}

function MetricCard({
  title,
  value,
  detail,
  icon,
  tone,
  to,
  loading = false,
  error = false,
}: {
  title: string;
  value: unknown;
  detail: string;
  icon: ReactNode;
  tone: MetricTone;
  to: string;
  loading?: boolean;
  error?: boolean;
}) {
  const content = (
    <>
      <div className="dashboard-kpi__top">
        <span className={`dashboard-kpi__icon dashboard-kpi__icon--${tone}`} aria-hidden="true">{icon}</span>
        <ArrowUpRight className="dashboard-kpi__action" size={19} aria-hidden="true" />
      </div>
      <span className="dashboard-kpi__label">{title}</span>
      <strong className="dashboard-kpi__value">{loading ? "…" : formatMetric(value)}</strong>
      <span className={`dashboard-kpi__detail${error ? " dashboard-kpi__detail--error" : ""}`}>
        {detail}
      </span>
    </>
  );

  return (
    <Link
      className={`dashboard-kpi dashboard-kpi--${tone}`}
      to={to}
      aria-busy={loading}
    >
      {content}
    </Link>
  );
}

const dashboardModules = [
  { to: "/admin/empleados", label: "Empleados", description: "Administra el equipo del taller.", icon: Users, roles: ["admin"] },
  { to: "/admin/inventario", label: "Inventario", description: "Revisa existencias y niveles mínimos.", icon: Package, roles: ["admin", "supervisor", "bodega"] },
  { to: "/admin/materiales", label: "Materiales", description: "Consulta y gestiona el catálogo.", icon: Layers, roles: ["admin", "bodega"] },
  { to: "/admin/proveedores", label: "Proveedores", description: "Consulta proveedores y sus materiales.", icon: Truck, roles: ["admin", "bodega"] },
  { to: "/admin/ordenes", label: "Órdenes de trabajo", description: "Da seguimiento a la producción.", icon: ClipboardList, roles: ["admin", "supervisor", "bodega"] },
  { to: "/admin/solicitudes-cotizacion", label: "Solicitudes de cotización", description: "Revisa solicitudes pendientes de atención.", icon: FileText, roles: ["admin"] },
  { to: "/admin/asistente", label: "Asistente de IA", description: "Consulta información operativa.", icon: Bot, roles: ["admin", "supervisor", "bodega"] },
];

export default function DashboardPage() {
  const { role } = useAuth();
  const canSeeEmployees = role === "admin";
  const canSeeInventory = role === "admin" || role === "supervisor" || role === "bodega";
  const canSeeOrders = role === "admin" || role === "supervisor" || role === "bodega";
  const canSeeRequests = role === "admin";
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [employeeCount, setEmployeeCount] = useState<number | null>(null);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState("");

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

  useEffect(() => {
    if (!canSeeEmployees) {
      setEmployeeCount(null);
      setEmployeeError("");
      setEmployeeLoading(false);
      return;
    }

    let active = true;
    const loadEmployeeCount = async () => {
      setEmployeeLoading(true);
      setEmployeeError("");
      try {
        const employees: unknown = await apiFetch("/employees");
        if (!Array.isArray(employees)) throw new Error("Respuesta de empleados no válida.");
        if (active) setEmployeeCount(employees.length);
      } catch {
        if (active) {
          setEmployeeCount(null);
          setEmployeeError("No fue posible cargar este indicador.");
        }
      } finally {
        if (active) setEmployeeLoading(false);
      }
    };

    void loadEmployeeCount();
    return () => {
      active = false;
    };
  }, [canSeeEmployees]);

  const orderStates = summary ? getOrderStates(summary) : [];
  const orderDistribution = getOrderDistribution(orderStates);
  const activityRaw = summary && getField(summary, ["actividad_reciente", "actividad", "recent_activity"]);
  const activity = Array.isArray(activityRaw) ? activityRaw.filter(isRecord) : [];
  const isDemo = summary && getField(summary, ["es_demo", "demo", "is_demo"]) === true;
  const totalMaterials = summary
    ? getField(summary, ["total_materiales", "materiales_total", "totalMaterials"])
    : undefined;
  const lowStockMaterials = summary
    ? getField(summary, ["materiales_stock_bajo", "materiales_con_existencias_bajas", "low_stock_materials"])
    : undefined;
  const lowStockCount = getNumericCount(lowStockMaterials);
  const quoteRequests = summary
    ? getField(summary, ["solicitudes_nuevas", "solicitudes_cotizacion_nuevas", "new_quote_requests"])
    : undefined;
  const headingLabel = role === "admin" ? "Administración"
    : role === "supervisor" ? "Operaciones"
      : "Inventario";
  const headingDescription = role === "bodega"
    ? "Control de existencias, catálogo de materiales y consulta de órdenes."
    : role === "supervisor"
      ? "Seguimiento de producción, órdenes de trabajo e inventario."
      : "Vista general del taller, inventario y actividad operativa.";
  const visibleModules = dashboardModules.filter((module) => role && module.roles.includes(role));

  return (
    <div className={`dashboard-page dashboard-page--${role ?? "guest"}`}>
      <header className="dashboard-hero page-heading">
        <div className="dashboard-hero__copy">
          <p className="dashboard-eyebrow">{headingLabel}</p>
          <h1>Resumen del taller</h1>
          <p className="dashboard-intro">{headingDescription}</p>
        </div>
        {isDemo && <span className="demo-badge">Datos de demostración</span>}
      </header>

      {loading && (
        <div className="dashboard-state dashboard-state--loading panel" role="status" aria-live="polite">
          <LoaderCircle size={22} aria-hidden="true" />
          <span>Cargando resumen...</span>
        </div>
      )}
      {!loading && error && (
        <div className="dashboard-state dashboard-state--error panel" role="alert">
          <div className="dashboard-state__message">
            <AlertTriangle size={22} aria-hidden="true" />
            <p>{error}</p>
          </div>
          <button className="secondary-button" type="button" onClick={() => void loadSummary()}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && summary && (
        <>
          <section className="dashboard-kpis" aria-label="Indicadores del taller">
            {canSeeEmployees && (
              <MetricCard
                title="Empleados registrados"
                value={employeeCount}
                detail={employeeError || (employeeLoading ? "Actualizando equipo" : "Personal del taller")}
                icon={<Users size={21} />}
                tone="leather"
                to="/admin/empleados"
                loading={employeeLoading}
                error={Boolean(employeeError)}
              />
            )}
            {canSeeInventory && (
              <>
                <MetricCard
                  title="Materiales en catálogo"
                  value={totalMaterials}
                  detail="Inventario de materiales"
                  icon={<Package size={21} />}
                  tone="leather"
                  to="/admin/inventario"
                />
                <MetricCard
                  title="Existencias bajas"
                  value={lowStockMaterials}
                  detail={lowStockCount === 0
                    ? "Sin alertas de stock bajo"
                    : lowStockCount === null
                      ? "Estado reportado por inventario"
                      : "Materiales que requieren revisión"}
                  icon={<AlertTriangle size={21} />}
                  tone="amber"
                  to="/admin/inventario"
                />
              </>
            )}
            {canSeeRequests && (
              <MetricCard
                title="Solicitudes de cotización nuevas"
                value={quoteRequests}
                detail="Pendientes de atención"
                icon={<FileText size={21} />}
                tone="terracotta"
                to="/admin/solicitudes-cotizacion"
              />
            )}
          </section>

          <div className="dashboard-insights-grid">
            {canSeeOrders && (
              <section className="dashboard-panel" aria-labelledby="dashboard-orders-title">
                <header className="dashboard-panel__header">
                  <div>
                    <p className="dashboard-section-kicker">Producción</p>
                    <h2 id="dashboard-orders-title">Órdenes por estado</h2>
                  </div>
                  <Link className="dashboard-panel__link" to="/admin/ordenes">
                    Ver órdenes <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </header>
                {orderDistribution.states.length > 0 ? (
                  <ul className="dashboard-status-chart" aria-label="Distribución de órdenes por estado">
                    {orderDistribution.states.map((state, index) => (
                      <li key={`${state.name}-${index}`} className="dashboard-status-chart__item">
                        <div className="dashboard-status-chart__label">
                          <span className={`dashboard-status-chart__dot dashboard-status-chart__dot--${state.tone}`} aria-hidden="true" />
                          <span>{state.name}</span>
                          <strong>{state.count}</strong>
                        </div>
                        <div
                          className="dashboard-status-chart__track"
                          role="img"
                          aria-label={`${state.count} de ${orderDistribution.total} órdenes en estado ${state.name}`}
                        >
                          <span
                            className={`dashboard-status-chart__fill dashboard-status-chart__fill--${state.tone}`}
                            style={{ width: `${state.share}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="dashboard-empty">
                    <ClipboardList size={23} aria-hidden="true" />
                    <p>No hay datos de órdenes por estado para mostrar.</p>
                  </div>
                )}
              </section>
            )}

            <section className="dashboard-panel" aria-labelledby="dashboard-activity-title">
              <header className="dashboard-panel__header">
                <div>
                  <p className="dashboard-section-kicker">Taller</p>
                  <h2 id="dashboard-activity-title">Actividad reciente</h2>
                </div>
                <Link className="dashboard-panel__link" to="/admin/ordenes">
                  Ver órdenes <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </header>
              {activity.length === 0 ? (
                <div className="dashboard-empty">
                  <Activity size={23} aria-hidden="true" />
                  <p>No hay actividad reciente para mostrar.</p>
                </div>
              ) : (
                <ol className="dashboard-activity-list">
                  {activity.map((item, index) => {
                    const code = getField(item, ["codigo_orden", "codigo"]);
                    const stateValue = getField(item, ["estado_nuevo", "nombre_estado_nuevo", "estado"]);
                    const stateLabel = formatMetric(stateValue);
                    const dateValue = getField(item, ["fecha_cambio", "fecha", "created_at"]);
                    const dateTime = typeof dateValue === "string" && !Number.isNaN(Date.parse(dateValue))
                      ? new Date(dateValue).toISOString()
                      : undefined;
                    const tone = getStatusTone(String(stateLabel));

                    return (
                      <li className="dashboard-activity-list__item" key={`${String(code)}-${index}`}>
                        <span className={`dashboard-activity-list__marker dashboard-activity-list__marker--${tone}`} aria-hidden="true" />
                        <div className="dashboard-activity-list__content">
                          <div className="dashboard-activity-list__heading">
                            <strong>{formatMetric(code)}</strong>
                            <span className={`dashboard-status-pill dashboard-status-pill--${tone}`}>{stateLabel}</span>
                          </div>
                          <time dateTime={dateTime}>{displayDate(dateValue)}</time>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>

          <section className="dashboard-modules" aria-labelledby="dashboard-modules-title">
            <header className="dashboard-modules__header">
              <div>
                <p className="dashboard-section-kicker">Acceso directo</p>
                <h2 id="dashboard-modules-title">Tus módulos</h2>
              </div>
            </header>
            <div className="dashboard-module-links">
              {visibleModules.map(({ to, label, description, icon: Icon }) => (
                <Link className="dashboard-module-link" to={to} key={to}>
                  <span className="dashboard-module-link__icon" aria-hidden="true"><Icon size={21} /></span>
                  <span className="dashboard-module-link__copy">
                    <strong>{to === "/admin/ordenes" && role === "bodega" ? "Consultar órdenes de trabajo" : label}</strong>
                    <span>{to === "/admin/ordenes" && role === "bodega" ? "Consulta órdenes y materiales consumidos." : description}</span>
                  </span>
                  <ArrowUpRight className="dashboard-module-link__arrow" size={18} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
