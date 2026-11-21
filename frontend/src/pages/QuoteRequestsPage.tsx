import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, Plus, Search, X } from "lucide-react";
import { supabase } from "../lib/supabase";

type Row = Record<string, unknown>;
const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

function displayDate(value: unknown) {
  if (typeof value !== "string" || !value) return "Sin fecha";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-CR");
}

function costaRicaWhatsApp(phone: unknown) {
  if (typeof phone !== "string") return "";
  let digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 8) digits = `506${digits}`;
  if (!digits.startsWith("506") || digits.length !== 11) return "";
  return `https://wa.me/${digits}`;
}

const proposedStates = ["RECIBIDA", "EN_REVISION", "CONTACTADA", "CERRADA"];

export default function QuoteRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<Row[]>([]);
  const [products, setProducts] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [requestResponse, productResponse] = await Promise.all([
        supabase.from("solicitud_cotizacion").select("*").order("created_at", { ascending: false }),
        supabase.from("producto").select("*").order("nombre"),
      ]);
      if (requestResponse.error) throw requestResponse.error;
      if (productResponse.error) throw productResponse.error;
      setRequests((requestResponse.data ?? []) as Row[]);
      setProducts((productResponse.data ?? []) as Row[]);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar las solicitudes: ${caught.message}`
        : "No fue posible cargar las solicitudes. Comprueba la conexión o tus permisos.");
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const types = useMemo(() =>
    [...new Set(requests.map((request) => text(request.tipo_solicitud)).filter(Boolean))],
  [requests]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return requests.filter((request) => {
      const product = products.find((item) => text(item.id_producto) === text(request.id_producto));
      const matchesSearch = !term || `${text(request.nombre_cliente)} ${text(request.telefono)} ${text(request.email)} ${text(product?.nombre)}`.toLocaleLowerCase().includes(term);
      return matchesSearch &&
        (!statusFilter || text(request.estado) === statusFilter) &&
        (!typeFilter || text(request.tipo_solicitud) === typeFilter);
    });
  }, [requests, products, search, statusFilter, typeFilter]);

  const advanceStatus = async () => {
    if (!selected || !supabase) return;
    const current = text(selected.estado);
    const nextIndex = proposedStates.indexOf(current) + 1;
    if (nextIndex <= 0 || nextIndex >= proposedStates.length) return;
    setUpdating(true);
    setError("");
    const next = proposedStates[nextIndex];
    const { error: updateError } = await supabase
      .from("solicitud_cotizacion")
      .update({ estado: next })
      .eq("id_cotizacion", Number(selected.id_cotizacion));
    if (updateError) {
      setError("No fue posible cambiar el estado de la solicitud.");
    } else {
      const updated = { ...selected, estado: next };
      setSelected(updated);
      setRequests((currentRequests) => currentRequests.map((request) =>
        text(request.id_cotizacion) === text(selected.id_cotizacion) ? updated : request));
    }
    setUpdating(false);
  };

  const whatsapp = costaRicaWhatsApp(selected?.telefono);

  return (
    <div>
      <section className="page-heading">
        <div><p>Ventas</p><h1>Solicitudes de cotización</h1></div>
      </section>
      <p className="proposal-note">Pantalla propuesta pendiente de aprobación. La conversión a orden requiere revisión y confirmación manual.</p>
      <section className="panel">
        <div className="inventory-filters">
          <label className="search-field"><span className="sr-only">Buscar solicitudes</span><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar cliente, teléfono o correo" /></label>
          <label><span>Estado</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Todos</option>{proposedStates.map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
          <label><span>Tipo</span><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">Todos</option>{types.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
        </div>
        {loading && <div className="empty-state" role="status">Cargando solicitudes...</div>}
        {!loading && error && <div className="inventory-state"><p role="alert">{error}</p><button type="button" className="secondary-button" onClick={() => void load()}>Reintentar</button></div>}
        {!loading && !error && filtered.length === 0 && <div className="empty-state"><h2>Sin solicitudes</h2><p>No hay solicitudes que coincidan con los filtros.</p></div>}
        {!loading && !error && filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Nombre</th><th>Contacto</th><th>Tipo</th><th>Producto</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {filtered.map((request) => {
                  const product = products.find((item) => text(item.id_producto) === text(request.id_producto));
                  return (
                    <tr key={text(request.id_cotizacion)}>
                      <td>{displayDate(request.created_at)}</td>
                      <td>{text(request.nombre_cliente)}</td>
                      <td>{text(request.telefono)}<br /><span className="muted">{text(request.email)}</span></td>
                      <td>{text(request.tipo_solicitud)}</td>
                      <td>{text(product?.nombre) || "-"}</td>
                      <td><span className="status">{text(request.estado)}</span></td>
                      <td><button type="button" className="secondary-button compact" onClick={() => setSelected(request)}>Ver detalle</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}>
          <aside className="quote-drawer" role="dialog" aria-modal="true" aria-labelledby="quote-detail-title">
            <div className="modal-heading">
              <div><p className="eyebrow">Solicitud</p><h2 id="quote-detail-title">{text(selected.nombre_cliente)}</h2></div>
              <button type="button" className="icon-button" aria-label="Cerrar detalle" onClick={() => setSelected(null)}><X size={20} /></button>
            </div>
            <dl className="inventory-details">
              <div><dt>Fecha</dt><dd>{displayDate(selected.created_at)}</dd></div>
              <div><dt>Estado</dt><dd>{text(selected.estado)}</dd></div>
              <div><dt>Tipo</dt><dd>{text(selected.tipo_solicitud)}</dd></div>
              <div><dt>Producto</dt><dd>{text(products.find((item) => text(item.id_producto) === text(selected.id_producto))?.nombre) || "-"}</dd></div>
              <div><dt>Teléfono</dt><dd>{text(selected.telefono)}</dd></div>
              <div><dt>Correo</dt><dd>{text(selected.email)}</dd></div>
              <div className="detail-wide"><dt>Descripción</dt><dd>{text(selected.descripcion) || "Sin descripción"}</dd></div>
            </dl>
            <div className="quote-actions">
              {whatsapp && <a className="secondary-button button-link" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={17} /> Contactar por WhatsApp</a>}
              {!whatsapp && <p className="field-hint">El teléfono no tiene un formato válido para WhatsApp.</p>}
              {text(selected.estado) !== "CERRADA" && (
                <button type="button" className="secondary-button" disabled={updating} onClick={() => void advanceStatus()}>
                  {updating ? "Actualizando..." : `Avanzar a ${proposedStates[Math.min(proposedStates.indexOf(text(selected.estado)) + 1, proposedStates.length - 1)]}`}
                </button>
              )}
              <button
                type="button"
                className="primary-button"
                onClick={() => navigate("/admin/ordenes/nueva", { state: { quote: selected } })}
              >
                <Plus size={17} /> Crear orden a partir de esta solicitud
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
