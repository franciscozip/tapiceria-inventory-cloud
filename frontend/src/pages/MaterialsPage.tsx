import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Trash2, Pencil } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api";

interface Material {
  id_material: number;
  nombre: string;
  id_tipo_material: number;
  tipo_material: string;
  unidad_medida: string;
  estado: string;
}

export default function MaterialsPage() {
  const { role } = useAuth();
  const canManageMaterials = role === "admin" || role === "bodega";
  const canDeleteMaterials = role === "admin";
  const [items, setItems] = useState<Material[]>([]);
  const [types, setTypes] = useState<Array<{ id_tipo_material: number; nombre: string }>>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState("");
  const [idTipo, setIdTipo] = useState("");
  const [unidad, setUnidad] = useState("");
  const [estado, setEstado] = useState("Activo");
  const [editing, setEditing] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [materials, materialTypes] = await Promise.all([
        apiFetch(`/materials?search=${encodeURIComponent(search)}`),
        apiFetch("/catalogs/material-types"),
      ]);
      setItems(materials);
      setTypes(materialTypes);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible cargar materiales.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManageMaterials) return;
    setError("");
    try {
      await apiFetch(editing === null ? "/materials" : `/materials/${editing}`, {
        method: editing === null ? "POST" : "PATCH",
        body: JSON.stringify({ nombre, id_tipo_material: Number(idTipo), unidad_medida: unidad, estado }),
      });
      setShowForm(false);
      setNombre("");
      setIdTipo("");
      setUnidad("");
      setEstado("Activo");
      setEditing(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible crear el material.");
    }
  };

  const edit = (item: Material) => {
    if (!canManageMaterials) return;
    setEditing(item.id_material);
    setNombre(item.nombre);
    setIdTipo(String(item.id_tipo_material));
    setUnidad(item.unidad_medida);
    setEstado(item.estado);
    setShowForm(true);
  };

  const remove = async (material: Material) => {
    if (!canDeleteMaterials) return;
    if (!window.confirm(`¿Eliminar el material "${material.nombre}"?`)) return;
    try {
      await apiFetch(`/materials/${material.id_material}`, { method: "DELETE" });
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible eliminar el material.");
    }
  };

  return (
    <div>
      <section className="page-heading">
        <div><p>Inventario</p><h1>Materiales</h1></div>
        {canManageMaterials && <button className="primary-button compact" onClick={() => { setEditing(null); setNombre(""); setIdTipo(""); setUnidad(""); setEstado("Activo"); setShowForm((value) => !value); }}><Plus size={18} /> Nuevo material</button>}
      </section>
      {showForm && canManageMaterials && (
        <form className="panel form-panel" onSubmit={save}>
          <label>Nombre<input value={nombre} onChange={(event) => setNombre(event.target.value)} required /></label>
          <label>Tipo<select value={idTipo} onChange={(event) => setIdTipo(event.target.value)} required><option value="">Seleccione</option>{types.map((type) => <option value={type.id_tipo_material} key={type.id_tipo_material}>{type.nombre}</option>)}</select></label>
          <label>Unidad<input value={unidad} onChange={(event) => setUnidad(event.target.value)} required /></label>
          <label>Estado<select value={estado} onChange={(event) => setEstado(event.target.value)}><option>Activo</option><option>Inactivo</option></select></label>
          <button className="primary-button" type="submit">{editing === null ? "Guardar" : "Actualizar"}</button>
        </form>
      )}
      <section className="panel">
        <div className="panel-toolbar">
          <div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyUp={(event) => event.key === "Enter" && void load()} placeholder="Buscar material" /></div>
        </div>
        {loading && <div className="empty-state">Cargando materiales...</div>}
        {!loading && error && <div className="alert error">{error}</div>}
        {!loading && !error && items.length === 0 && <div className="empty-state">No hay materiales registrados.</div>}
        {!loading && items.length > 0 && (
          <div className="table-wrap"><table><thead><tr><th>Material</th><th>Tipo</th><th>Unidad</th><th>Estado</th><th></th></tr></thead>
            <tbody>{items.map((item) => <tr key={item.id_material}><td>{item.nombre}</td><td>{item.tipo_material}</td><td>{item.unidad_medida}</td><td><span className={item.estado === "Activo" ? "status active" : "status"}>{item.estado}</span></td><td>{canManageMaterials && <button className="icon-button" onClick={() => edit(item)} title="Editar"><Pencil size={18} /></button>}{canDeleteMaterials && <button className="icon-button" onClick={() => void remove(item)} title="Eliminar"><Trash2 size={18} /></button>}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
