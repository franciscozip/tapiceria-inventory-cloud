import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, ClipboardList, Package, Users, Boxes, Truck } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api";

export default function DashboardPage() {
  const { role } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/dashboard/summary")
      .then(setSummary)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "No fue posible cargar el resumen."));
  }, []);
  const cards = [
    { to: "/employees", title: "Empleados", text: "Gestionar cuentas y estados", icon: Users, adminOnly: true },
    { to: "/inventory", title: "Inventario", text: "Consultar materiales y stock", icon: Package, adminOnly: false },
    { to: "/materials", title: "Materiales", text: "Gestionar catálogo de materiales", icon: Boxes, adminOnly: false },
    { to: "/suppliers", title: "Proveedores", text: "Gestionar proveedores y contactos", icon: Truck, adminOnly: false },
    { to: "/work-orders", title: "Órdenes", text: "Revisar el estado operativo", icon: ClipboardList, adminOnly: false },
    { to: "/assistant", title: "Asistente IA", text: "Consultar información en lenguaje natural", icon: Bot, adminOnly: false },
  ];

  return (
    <div>
      <section className="page-heading">
        <div><p>Panel principal</p><h1>Bienvenido a Cuero Vivo</h1></div>
      </section>
      {error && <div className="alert error">{error}</div>}
      {summary && <section className="card-grid metric-grid">
        <div className="feature-card"><h2>{summary.active_employees}</h2><p>Empleados activos</p></div>
        <div className="feature-card"><h2>{summary.active_materials}</h2><p>Materiales activos</p></div>
        <div className="feature-card"><h2>{summary.stock_warnings}</h2><p>Alertas de stock</p></div>
        <div className="feature-card"><h2>{summary.active_orders}</h2><p>Órdenes activas</p></div>
      </section>}
      <section className="card-grid">
        {cards.filter((card) => !card.adminOnly || role === "admin").map(({ to, title, text, icon: Icon }) => (
          <Link className="feature-card" key={to} to={to}>
            <div className="feature-icon"><Icon size={22} /></div>
            <h2>{title}</h2>
            <p>{text}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
