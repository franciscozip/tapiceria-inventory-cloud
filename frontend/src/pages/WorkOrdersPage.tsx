import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search, Pencil } from "lucide-react";
import { apiFetch } from "../lib/api";

export default function WorkOrdersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [catalogs, setCatalogs] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [statusId, setStatusId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [priority, setPriority] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [orders, data] = await Promise.all([
        apiFetch(`/work-orders?search=${encodeURIComponent(search)}`),
        apiFetch("/catalogs/work-orders"),
      ]);
      setItems(orders);
      setCatalogs(data);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible cargar las órdenes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await apiFetch("/work-orders", {
        method: "POST",
        body: JSON.stringify({ descripcion: description, id_estado: Number(statusId), id_tipo_tapizado: Number(typeId), prioridad: priority || null }),
      });
      setShowForm(false);
      setDescription("");
      setStatusId("");
      setTypeId("");
      setPriority("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No fue posible crear la orden.");
    }
  };

  const openDetail = async (id: number) => {
    try { setSelected(await apiFetch(`/work-orders/${id}`)); setError(""); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible cargar el detalle."); }
  };

  const updateDetail = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await apiFetch(`/work-orders/${selected.id_orden}`, {
        method: "PATCH",
        body: JSON.stringify({
          descripcion: selected.descripcion, observaciones: selected.observaciones,
          prioridad: selected.prioridad || null, id_estado: Number(selected.id_estado),
          fecha_inicio: selected.fecha_inicio || null, fecha_fin_estimada: selected.fecha_fin_estimada || null,
        }),
      });
      await openDetail(selected.id_orden); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible actualizar la orden."); }
    finally { setSaving(false); }
  };

  const addMaterial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await apiFetch(`/work-orders/${selected.id_orden}/materials`, { method: "POST", body: JSON.stringify({
        id_material: Number(data.get("id_material")), cantidad_consumida: Number(data.get("cantidad_consumida")),
        unidad_medida: data.get("unidad_medida"), observaciones: data.get("observaciones") || null,
      })});
      event.currentTarget.reset(); await openDetail(selected.id_orden);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible registrar el consumo."); }
  };

  const addEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await apiFetch(`/work-orders/${selected.id_orden}/employees`, { method: "POST", body: JSON.stringify({
        id_empleado: Number(data.get("id_empleado")), rol: data.get("rol"),
      })});
      event.currentTarget.reset(); await openDetail(selected.id_orden);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible asignar el empleado."); }
  };

  return (
    <div>
      <section className="page-heading"><div><p>Taller</p><h1>Órdenes de trabajo</h1></div><button className="primary-button compact" onClick={() => setShowForm((value) => !value)}><Plus size={18} /> Nueva orden</button></section>
      {showForm && <form className="panel form-panel" onSubmit={submit}>
        <label>Descripción<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        <label>Estado<select value={statusId} onChange={(event) => setStatusId(event.target.value)} required><option value="">Seleccione</option>{catalogs?.statuses.map((status: any) => <option value={status.id_estado} key={status.id_estado}>{status.nombre}</option>)}</select></label>
        <label>Tipo de tapizado<select value={typeId} onChange={(event) => setTypeId(event.target.value)} required><option value="">Seleccione</option>{catalogs?.upholstery_types.map((type: any) => <option value={type.id_tipo_tapizado} key={type.id_tipo_tapizado}>{type.nombre}</option>)}</select></label>
        <label>Prioridad<select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">Sin prioridad</option><option>Alta</option><option>Media</option><option>Baja</option></select></label>
        <button className="primary-button" type="submit">Guardar</button>
      </form>}
      <section className="panel">
        <div className="panel-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyUp={(event) => event.key === "Enter" && void load()} placeholder="Buscar orden" /></div></div>
        {loading && <div className="empty-state">Cargando órdenes...</div>}
        {!loading && error && <div className="alert error">{error}</div>}
        {!loading && !error && items.length === 0 && <div className="empty-state">No hay órdenes registradas.</div>}
        {!loading && items.length > 0 && <div className="table-wrap"><table><thead><tr><th>#</th><th>Descripción</th><th>Estado</th><th>Tipo</th><th>Prioridad</th><th>Fecha estimada</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id_orden}><td>{item.id_orden}</td><td>{item.descripcion ?? "-"}</td><td>{item.estado}</td><td>{item.tipo_tapizado}</td><td>{item.prioridad ?? "-"}</td><td>{item.fecha_fin_estimada ?? "-"}</td><td><button className="icon-button" title="Ver y editar" onClick={() => void openDetail(item.id_orden)}><Pencil size={17} /></button></td></tr>)}</tbody></table></div>}
      </section>
      {selected && <section className="panel form-panel">
        <h2>Orden #{selected.id_orden}</h2>
        <form onSubmit={updateDetail}>
          <label>Descripción<textarea value={selected.descripcion ?? ""} onChange={(event) => setSelected({ ...selected, descripcion: event.target.value })} /></label>
          <label>Observaciones<textarea value={selected.observaciones ?? ""} onChange={(event) => setSelected({ ...selected, observaciones: event.target.value })} /></label>
          <label>Prioridad<select value={selected.prioridad ?? ""} onChange={(event) => setSelected({ ...selected, prioridad: event.target.value })}><option value="">Sin prioridad</option><option>Alta</option><option>Media</option><option>Baja</option></select></label>
          <label>Estado<select value={selected.id_estado} onChange={(event) => setSelected({ ...selected, id_estado: event.target.value })}>{catalogs?.statuses.map((status: any) => <option value={status.id_estado} key={status.id_estado}>{status.nombre}</option>)}</select></label>
          <label>Inicio<input type="date" value={selected.fecha_inicio ?? ""} onChange={(event) => setSelected({ ...selected, fecha_inicio: event.target.value })} /></label>
          <label>Fin estimado<input type="date" value={selected.fecha_fin_estimada ?? ""} onChange={(event) => setSelected({ ...selected, fecha_fin_estimada: event.target.value })} /></label>
          <button className="primary-button" disabled={saving} type="submit">{saving ? "Guardando..." : "Actualizar orden"}</button>
        </form>
        <h3>Materiales consumidos</h3>
        {selected.materials?.map((material: any) => <p key={material.id_otm}>{material.material}: {material.cantidad_consumida} {material.unidad_medida}</p>)}
        <form onSubmit={addMaterial}><select name="id_material" required><option value="">Material</option>{(catalogs?.materials ?? []).map((material: any) => <option value={material.id_material} key={material.id_material}>{material.nombre}</option>)}</select><input name="cantidad_consumida" type="number" min="0" step="any" placeholder="Cantidad" required /><input name="unidad_medida" placeholder="Unidad" required /><button className="primary-button" type="submit">Agregar consumo</button></form>
        <h3>Empleados asignados</h3>
        {selected.employees?.map((employee: any) => <p key={employee.id_ote}>{employee.nombre} {employee.apellido1} — {employee.rol}</p>)}
        <form onSubmit={addEmployee}><select name="id_empleado" required><option value="">Empleado</option>{(catalogs?.employees ?? []).map((employee: any) => <option value={employee.id_empleado} key={employee.id_empleado}>{employee.id_empleado} — {employee.puesto}</option>)}</select><input name="rol" placeholder="Rol en la orden" required /><button className="primary-button" type="submit">Asignar empleado</button></form>
      </section>}
    </div>
  );
}
