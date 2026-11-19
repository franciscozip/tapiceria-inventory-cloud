import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Package, ClipboardList, Users, Bot, LogOut, Truck, Boxes } from "lucide-react";
import { useAuth } from "../auth/AuthContext";

export default function AppLayout() {
  const { role, displayName, signOut } = useAuth();
  const nav = [
    { to: "/dashboard", label: "Home", icon: LayoutDashboard, roles: ["admin", "supervisor", "bodega"] },
    { to: "/employees", label: "Empleados", icon: Users, roles: ["admin"] },
    { to: "/materials", label: "Materiales", icon: Boxes, roles: ["admin", "supervisor", "bodega"] },
    { to: "/inventory", label: "Inventario", icon: Package, roles: ["admin", "supervisor", "bodega"] },
    { to: "/suppliers", label: "Proveedores", icon: Truck, roles: ["admin", "supervisor", "bodega"] },
    { to: "/work-orders", label: "Órdenes", icon: ClipboardList, roles: ["admin", "supervisor", "bodega"] },
    { to: "/assistant", label: "Asistente IA", icon: Bot, roles: ["admin", "supervisor", "bodega"] },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><div className="brand-mark">CV</div><strong>Cuero Vivo</strong></div>
        <nav>
          {nav.filter((item) => item.roles.includes(role ?? "bodega")).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>
        <button className="logout-button" onClick={() => void signOut()}><LogOut size={18} /> Cerrar sesión</button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div>
            <span>Cuero Vivo</span>
            <strong>{role ? role.toUpperCase() : "Sesión"}</strong>
          </div>
          <div className="user-chip">{displayName || "Usuario"}</div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
