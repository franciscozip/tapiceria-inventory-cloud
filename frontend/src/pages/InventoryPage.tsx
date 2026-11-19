import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { apiFetch } from "../lib/api";

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [materialId, setMaterialId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [location, setLocation] = useState("");
  const [batch, setBatch] = useState("");
  const [status, setStatus] = useState("Disponible");
  const [editing, setEditing] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [inventory, materialList] = await Promise.all([
        apiFetch(`/inventory?search=${encodeURIComponent(search)}`),
        apiFetch("/materials"),
      ]);
      setItems(inventory);
      setMaterials(materialList);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible cargar el inventario.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (Number(quantity) < 0) {
      setError("La cantidad no puede ser negativa.");
      return;
    }
    try {
      await apiFetch(editing === null ? "/inventory" : `/inventory/${editing}`, {
        method: editing === null ? "POST" : "PATCH",
        body: JSON.stringify({ id_material: Number(materialId), cantidad: Number(quantity), ubicacion: location, lote: batch, estado: status }),
      });
      setShowForm(false);
      setMaterialId("");
      setQuantity("");
      setLocation("");
      setBatch("");
      setStatus("Disponible");
      setEditing(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible guardar el inventario.");
    }
  };

  const edit = (item: any) => {
    setEditing(item.id_inventario);
    setMaterialId(String(item.id_material));
    setQuantity(String(item.cantidad));
    setLocation(item.ubicacion ?? "");
    setBatch(item.lote ?? "");
    setStatus(item.estado ?? "Disponible");
    setShowForm(true);
  };

  const remove = async (item: any) => {
    if (!window.confirm(`¿Eliminar el registro de ${item.material}?`)) return;
    try { await apiFetch(`/inventory/${item.id_inventario}`, { method: "DELETE" }); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible eliminar el registro."); }
  };

  return (
    <div>
      <section className="page-heading"><div><p>Existencias</p><h1>Inventario</h1></div><button className="primary-button compact" onClick={() => setShowForm((value) => !value)}><Plus size={18} /> Nuevo registro</button></section>
      {showForm && <form className="panel form-panel" onSubmit={save}>
        <label>Material<select value={materialId} onChange={(event) => setMaterialId(event.target.value)} required><option value="">Seleccione</option>{materials.map((material) => <option value={material.id_material} key={material.id_material}>{material.nombre}</option>)}</select></label>
        <label>Cantidad<input type="number" min="0" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
        <label>Ubicación<input value={location} onChange={(event) => setLocation(event.target.value)} /></label>
        <label>Lote<input value={batch} onChange={(event) => setBatch(event.target.value)} /></label>
        <label>Estado<select value={status} onChange={(event) => setStatus(event.target.value)}><option>Disponible</option><option>Agotado</option><option>Inactivo</option></select></label>
        <button className="primary-button" type="submit">{editing === null ? "Guardar" : "Actualizar"}</button>
      </form>}
      <section className="panel">
        <div className="panel-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyUp={(event) => event.key === "Enter" && void load()} placeholder="Buscar material" /></div></div>
        {loading && <div className="empty-state">Cargando inventario...</div>}
        {!loading && error && <div className="alert error">{error}</div>}
        {!loading && !error && items.length === 0 && <div className="empty-state">No hay registros de inventario.</div>}
        {!loading && items.length > 0 && <div className="table-wrap"><table><thead><tr><th>Material</th><th>Cantidad</th><th>Unidad</th><th>Ubicación</th><th>Lote</th><th>Estado</th><th>Stock</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id_inventario}><td>{item.material}</td><td>{item.cantidad}</td><td>{item.unidad_medida}</td><td>{item.ubicacion ?? "-"}</td><td>{item.lote ?? "-"}</td><td>{item.estado ?? "-"}</td><td>{item.bajo_stock ? <span className="status">Bajo</span> : <span className="status active">OK</span>}</td><td><button className="icon-button" title="Editar" onClick={() => edit(item)}><Pencil size={17} /></button><button className="icon-button" title="Eliminar" onClick={() => void remove(item)}><Trash2 size={17} /></button></td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}
