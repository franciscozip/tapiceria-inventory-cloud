import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRightLeft, Plus, Search } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import InventoryStatus from "../components/InventoryStatus";
import {
  attachInventoryRelations,
  formatQuantity,
  getExistenceStatus,
  INVENTORY_COLUMNS,
  MATERIAL_COLUMNS,
  MATERIAL_TYPE_COLUMNS,
  type InventoryRecord,
  type InventoryRecordRow,
  type InventoryMaterialRow,
  type MaterialType,
} from "../lib/inventory";
import { supabase } from "../lib/supabase";

type StatusFilter = "all" | "none" | "low" | "available";

function matchesStatus(item: InventoryRecord, filter: StatusFilter) {
  if (filter === "all") return true;
  const status = getExistenceStatus(item.cantidad, item.material?.stock_minimo);
  if (filter === "none") return status === "Sin existencias";
  if (filter === "low") return status === "Bajo";
  return status === "Disponible";
}

export default function InventoryPage() {
  const { role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState<InventoryRecord[]>([]);
  const [types, setTypes] = useState<MaterialType[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canWrite = role === "admin" || role === "bodega";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const client = supabase;
    if (!client) {
      setError("La conexión con Supabase no está configurada.");
      setLoading(false);
      return;
    }

    try {
      const [inventoryResponse, materialResponse, typeResponse] = await Promise.all([
        client.from("inventario").select(INVENTORY_COLUMNS).order("id_inventario"),
        client.from("material").select(MATERIAL_COLUMNS).order("nombre"),
        client.from("tipomaterial").select(MATERIAL_TYPE_COLUMNS).order("nombre"),
      ]);
      if (inventoryResponse.error) throw inventoryResponse.error;
      if (materialResponse.error) throw materialResponse.error;
      if (typeResponse.error) throw typeResponse.error;
      setItems(attachInventoryRelations(
        (inventoryResponse.data ?? []) as InventoryRecordRow[],
        (materialResponse.data ?? []) as InventoryMaterialRow[],
        (typeResponse.data ?? []) as MaterialType[],
      ));
      setTypes((typeResponse.data ?? []) as MaterialType[]);
    } catch (caught) {
      setError(caught instanceof Error
        ? `No fue posible cargar el inventario: ${caught.message}`
        : "No fue posible cargar el inventario. Comprueba la conexión o tus permisos.");
      setItems([]);
      setTypes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const state = location.state as { inventoryNotice?: unknown } | null;
    if (typeof state?.inventoryNotice === "string") {
      setNotice(state.inventoryNotice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const name = item.material?.nombre ?? "";
      const matchesSearch = !normalizedSearch || name.toLocaleLowerCase().includes(normalizedSearch);
      const matchesType = !typeFilter || String(item.material?.id_tipo_material ?? "") === typeFilter;
      return matchesSearch && matchesType && matchesStatus(item, statusFilter);
    });
  }, [items, search, typeFilter, statusFilter]);

  const lowStockCount = items.filter((item) =>
    getExistenceStatus(item.cantidad, item.material?.stock_minimo) === "Bajo",
  ).length;

  return (
    <div>
      <section className="page-heading">
        <div><p>Existencias</p><h1>Inventario</h1></div>
        <div className="heading-actions">
          <Link className="secondary-button button-link" to="/admin/inventario/movimientos">
            <ArrowRightLeft size={17} /> Movimientos
          </Link>
          {canWrite && (
            <Link className="primary-button compact button-link" to="/admin/inventario/nuevo">
              <Plus size={18} /> Agregar artículo
            </Link>
          )}
        </div>
      </section>

      {notice && <div className="alert warning inventory-notice" role="status">{notice}<button className="inline-button" type="button" onClick={() => setNotice("")}>Cerrar</button></div>}

      {!loading && !error && (
        <section className="card-grid inventory-metrics" aria-label="Indicadores de inventario">
          <article className="feature-card"><p>Total de artículos</p><h2>{items.length}</h2></article>
          <article className="feature-card"><p>Artículos con existencias bajas</p><h2>{lowStockCount}</h2></article>
        </section>
      )}

      {error && !loading && (
        <div className="panel inventory-state" role="alert">
          <p>{error}</p>
          <button className="secondary-button" type="button" onClick={() => void load()}>Reintentar</button>
        </div>
      )}

      <section className="panel">
        <div className="inventory-filters">
          <label className="search-field">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Buscar por nombre de material</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre" />
          </label>
          <label>
            <span className="sr-only">Filtrar por tipo de material</span>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="">Todos los tipos</option>
              {types.map((type) => <option key={type.id_tipo_material} value={type.id_tipo_material}>{type.nombre}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por estado de existencia</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
              <option value="all">Todos los estados</option>
              <option value="none">Sin existencias</option>
              <option value="low">Bajo</option>
              <option value="available">Disponible</option>
            </select>
          </label>
        </div>

        {loading && <div className="inventory-state" role="status">Cargando inventario...</div>}
        {!loading && !error && items.length === 0 && (
          <div className="empty-state"><h2>Inventario vacío</h2><p>No hay artículos registrados.</p></div>
        )}
        {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
          <div className="empty-state"><h2>Sin resultados</h2><p>No hay artículos que coincidan con los filtros seleccionados.</p></div>
        )}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Material</th><th scope="col">Tipo</th><th scope="col">Unidad</th>
                  <th scope="col">Cantidad</th><th scope="col">Nivel mínimo</th><th scope="col">Ubicación</th>
                  <th scope="col">Estado de existencia</th><th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id_inventario}>
                    <td>{item.material?.nombre ?? "—"}</td>
                    <td>{item.material?.tipomaterial?.nombre ?? "—"}</td>
                    <td>{item.material?.unidad_medida ?? "—"}</td>
                    <td>{formatQuantity(item.cantidad)}</td>
                    <td>{formatQuantity(item.material?.stock_minimo)}</td>
                    <td>{item.ubicacion || "—"}</td>
                    <td><InventoryStatus quantity={item.cantidad} minimum={item.material?.stock_minimo} /></td>
                    <td>
                      <div className="table-actions">
                        <Link className="table-action-link" to={`/admin/inventario/${item.id_inventario}`}>Ver</Link>
                        {canWrite && <Link className="table-action-link" to={`/admin/inventario/${item.id_inventario}/editar`}>Editar</Link>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
