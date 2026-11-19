import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { apiFetch } from "../lib/api";

export default function SuppliersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ cedula: "", nombre: "", apellido1: "", apellido2: "", telefono: "", email: "", contacto: "", direccion: "" });
  const [status, setStatus] = useState("Activo");
  const [editing, setEditing] = useState<number | null>(null);
  const [relationshipSupplier, setRelationshipSupplier] = useState<any>(null);
  const [supplierMaterials, setSupplierMaterials] = useState<any[]>([]);
  const [materialId, setMaterialId] = useState("");
  const [materials, setMaterials] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await apiFetch(`/suppliers?search=${encodeURIComponent(search)}`));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible cargar proveedores.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await apiFetch(editing === null ? "/suppliers" : `/suppliers/${editing}`, {
        method: editing === null ? "POST" : "PATCH",
        body: JSON.stringify({ ...form, estado: status }),
      });
      setShowForm(false);
      setForm({ cedula: "", nombre: "", apellido1: "", apellido2: "", telefono: "", email: "", contacto: "", direccion: "" });
      setEditing(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible crear el proveedor.");
    }
  };

  const edit = (item: any) => {
    setEditing(item.id_proveedor);
    setForm({ cedula: item.cedula ?? "", nombre: item.nombre ?? "", apellido1: item.apellido1 ?? "", apellido2: item.apellido2 ?? "", telefono: item.telefono ?? "", email: item.email ?? "", contacto: item.contacto ?? "", direccion: item.direccion ?? "" });
    setStatus(item.estado ?? "Activo");
    setShowForm(true);
  };

  const remove = async (item: any) => {
    if (!window.confirm(`¿Eliminar el proveedor ${item.nombre} ${item.apellido1}?`)) return;
    try { await apiFetch(`/suppliers/${item.id_proveedor}`, { method: "DELETE" }); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible eliminar el proveedor."); }
  };

  const openRelationships = async (supplier: any) => {
    try {
      const [relationships, materialList] = await Promise.all([
        apiFetch(`/suppliers/${supplier.id_proveedor}/materials`),
        apiFetch("/materials"),
      ]);
      setRelationshipSupplier(supplier); setSupplierMaterials(relationships); setMaterials(materialList);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible cargar las relaciones."); }
  };

  const addRelationship = async () => {
    if (!relationshipSupplier || !materialId) return;
    try {
      await apiFetch(`/suppliers/${relationshipSupplier.id_proveedor}/materials`, {
        method: "POST",
        body: JSON.stringify({ id_material: Number(materialId), precio_unitario: 0, tiempo_entrega_dias: 0, condiciones: "Pendiente" }),
      });
      setMaterialId(""); await openRelationships(relationshipSupplier);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible asociar el material."); }
  };

  return (
    <div>
      <section className="page-heading"><div><p>Compras</p><h1>Proveedores</h1></div><button className="primary-button compact" onClick={() => setShowForm((value) => !value)}><Plus size={18} /> Nuevo proveedor</button></section>
      {showForm && <form className="panel form-panel" onSubmit={submit}>
        {([["cedula","Cédula"],["nombre","Nombre"],["apellido1","Primer apellido"],["apellido2","Segundo apellido"],["telefono","Teléfono"],["email","Correo"],["contacto","Contacto"],["direccion","Dirección"]] as const).map(([key,label]) => (
          <label key={key}>{label}<input value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} required={["cedula","nombre","apellido1","contacto","direccion"].includes(key)} /></label>
        ))}
        <label>Estado<select value={status} onChange={(event) => setStatus(event.target.value)}><option>Activo</option><option>Inactivo</option></select></label>
        <button className="primary-button" type="submit">{editing === null ? "Guardar proveedor" : "Actualizar proveedor"}</button>
      </form>}
      <section className="panel">
        <div className="panel-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyUp={(event) => event.key === "Enter" && void load()} placeholder="Buscar proveedor" /></div></div>
        {loading && <div className="empty-state">Cargando proveedores...</div>}
        {!loading && error && <div className="alert error">{error}</div>}
        {!loading && !error && items.length === 0 && <div className="empty-state">No hay proveedores registrados.</div>}
        {!loading && items.length > 0 && <div className="table-wrap"><table><thead><tr><th>Proveedor</th><th>Cédula</th><th>Contacto</th><th>Teléfono</th><th>Correo</th><th>Estado</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id_proveedor}><td>{item.nombre} {item.apellido1}</td><td>{item.cedula}</td><td>{item.contacto}</td><td>{item.telefono}</td><td>{item.email}</td><td><span className={item.estado === "Activo" ? "status active" : "status"}>{item.estado}</span></td><td><button className="icon-button" title="Editar" onClick={() => edit(item)}><Pencil size={17} /></button><button className="icon-button" title="Materiales" onClick={() => void openRelationships(item)}>+</button><button className="icon-button" title="Eliminar" onClick={() => void remove(item)}><Trash2 size={17} /></button></td></tr>)}</tbody></table></div>}
      </section>
      {relationshipSupplier && <section className="panel form-panel"><h2>Materiales de {relationshipSupplier.nombre}</h2>
        {supplierMaterials.map((item) => <p key={item.id_pm}>{item.material} — precio {item.precio_unitario}</p>)}
        <select value={materialId} onChange={(event) => setMaterialId(event.target.value)}><option value="">Seleccione un material</option>{materials.map((material) => <option value={material.id_material} key={material.id_material}>{material.nombre}</option>)}</select>
        <button className="primary-button" type="button" onClick={() => void addRelationship()}>Asociar material</button>
      </section>}
    </div>
  );
}
