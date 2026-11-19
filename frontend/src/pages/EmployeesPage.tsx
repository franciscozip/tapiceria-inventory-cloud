import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search, UserX, Pencil } from "lucide-react";
import { apiFetch } from "../lib/api";

type Employee = {
  id_empleado: number; cedula: string; nombre: string; apellido1: string;
  apellido2?: string; telefono?: string; email?: string; puesto?: string;
  fecha_ingreso?: string; experiencia?: string; estado?: string; observaciones?: string;
};

const emptyForm = { cedula: "", nombre: "", apellido1: "", apellido2: "", telefono: "", email: "", puesto: "", fecha_ingreso: "", experiencia: "", estado: "Activo", observaciones: "" };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setEmployees(await apiFetch("/employees")); setError(""); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible cargar empleados."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ""));
      await apiFetch(editing === null ? "/employees" : `/employees/${editing}`, {
        method: editing === null ? "POST" : "PATCH", body: JSON.stringify(body),
      });
      setForm(emptyForm); setEditing(null); setShowForm(false); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible guardar el empleado."); }
    finally { setSaving(false); }
  };

  const edit = (employee: Employee) => {
    setEditing(employee.id_empleado);
    setShowForm(true);
    setForm({
    cedula: employee.cedula ?? "", nombre: employee.nombre ?? "", apellido1: employee.apellido1 ?? "",
    apellido2: employee.apellido2 ?? "", telefono: employee.telefono ?? "", email: employee.email ?? "",
    puesto: employee.puesto ?? "", fecha_ingreso: employee.fecha_ingreso ?? "", experiencia: employee.experiencia ?? "",
    estado: employee.estado ?? "Activo", observaciones: employee.observaciones ?? "",
    });
  };

  const deactivate = async (employee: Employee) => {
    if (!window.confirm(`¿Desactivar a ${employee.nombre} ${employee.apellido1}?`)) return;
    try { await apiFetch(`/employees/${employee.id_empleado}/deactivate`, { method: "POST" }); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "No fue posible desactivar el empleado."); }
  };

  const filtered = employees.filter((employee) => `${employee.nombre} ${employee.apellido1} ${employee.email ?? ""} ${employee.puesto ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  return <div>
    <section className="page-heading"><div><p>Administración</p><h1>Empleados</h1></div>
      <button className="primary-button compact" onClick={() => { setEditing(null); setForm(emptyForm); setShowForm(true); }}><Plus size={18} /> Nuevo empleado</button>
    </section>
    {(showForm || editing !== null) && <form className="panel form-panel" onSubmit={submit}>
      {(["cedula","nombre","apellido1","apellido2","telefono","email","puesto","fecha_ingreso","experiencia","observaciones"] as const).map((key) =>
        <label key={key}>{key.replace("_", " ")}<input type={key === "fecha_ingreso" ? "date" : key === "email" ? "email" : "text"} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required={["cedula","nombre","apellido1","puesto"].includes(key)} /></label>)}
      <label>Estado<select value={form.estado} onChange={(event) => setForm({ ...form, estado: event.target.value })}><option>Activo</option><option>Inactivo</option></select></label>
      <button className="primary-button" disabled={saving} type="submit">{saving ? "Guardando..." : "Guardar empleado"}</button>
    </form>}
    <section className="panel"><div className="panel-toolbar"><div className="search-field"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar empleado" /></div></div>
      {loading && <div className="empty-state">Cargando empleados...</div>}
      {!loading && error && <div className="alert error">{error}</div>}
      {!loading && !error && <div className="table-wrap"><table><thead><tr><th>Empleado</th><th>Correo</th><th>Puesto</th><th>Estado</th><th /></tr></thead><tbody>
        {filtered.map((employee) => <tr key={employee.id_empleado}><td>{employee.nombre} {employee.apellido1}</td><td>{employee.email ?? "-"}</td><td>{employee.puesto ?? "-"}</td><td><span className={employee.estado === "Activo" ? "status active" : "status"}>{employee.estado ?? "Sin estado"}</span></td><td><button className="icon-button" title="Editar" onClick={() => edit(employee)}><Pencil size={17} /></button>{employee.estado === "Activo" && <button className="icon-button" title="Desactivar" onClick={() => void deactivate(employee)}><UserX size={17} /></button>}</td></tr>)}
      </tbody></table></div>}
    </section>
  </div>;
}
