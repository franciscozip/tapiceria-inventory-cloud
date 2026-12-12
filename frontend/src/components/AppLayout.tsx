import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bot, ClipboardList, FileText, Layers, LayoutDashboard, LogOut, Menu, Package, Truck, UserRound, Users, X,
} from "lucide-react";
import { useAuth, type AppRole } from "../auth/AuthContext";

const navigation = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "bodega", "supervisor"] },
  { to: "/admin/empleados", label: "Empleados", icon: Users, roles: ["admin"] },
  { to: "/admin/inventario", label: "Inventario", icon: Package, roles: ["admin", "bodega", "supervisor"] },
  { to: "/admin/materiales", label: "Materiales", icon: Layers, roles: ["admin", "bodega"] },
  { to: "/admin/proveedores", label: "Proveedores", icon: Truck, roles: ["admin", "bodega"] },
  { to: "/admin/ordenes", label: "Órdenes de trabajo", icon: ClipboardList, roles: ["admin", "bodega", "supervisor"] },
  { to: "/admin/solicitudes-cotizacion", label: "Solicitudes de cotización", icon: FileText, roles: ["admin"] },
  { to: "/admin/asistente", label: "Asistente de IA", icon: Bot, roles: ["admin", "supervisor", "bodega"] },
  { to: "/admin/perfil", label: "Perfil", icon: UserRound, roles: ["admin", "bodega", "supervisor"] },
];

const sectionTitles: Record<string, string> = {
  dashboard: "Dashboard",
  empleados: "Empleados",
  inventario: "Inventario",
  materiales: "Materiales",
  proveedores: "Proveedores",
  movimientos: "Movimientos de inventario",
  nuevo: "Agregar artículo",
  editar: "Editar artículo",
  ordenes: "Órdenes de trabajo",
  "solicitudes-cotizacion": "Solicitudes de cotización",
  asistente: "Asistente de IA",
  perfil: "Perfil",
};

const roleLabels: Record<AppRole, string> = {
  admin: "Administrador",
  bodega: "Bodega",
  supervisor: "Supervisor",
  cliente: "Cliente",
};

export default function AppLayout() {
  const { role, displayName, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const pathParts = location.pathname.split("/").filter(Boolean);
  const section = pathParts[pathParts.length - 1] ?? "dashboard";
  const sectionTitle = location.pathname.startsWith("/admin/inventario/") && !sectionTitles[section]
    ? "Detalle de inventario"
    : sectionTitles[section] ?? "Administración";

  const handleSignOut = async () => {
    setLogoutError("");
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch {
      setLogoutError("No fue posible cerrar sesión. Intenta de nuevo.");
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar${menuOpen ? " open" : ""}`}>
        <div className="sidebar-brand">
          <img src="/cuero-vivo-logo.jpg" alt="" />
          <div className="sidebar-brand-copy">
            <strong>Cuero Vivo</strong>
            <span>Gestión del taller</span>
          </div>
        </div>
        <nav id="admin-navigation" aria-label="Navegación administrativa">
          {navigation
            .filter((item) => role && item.roles.includes(role))
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls="admin-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <div className="topbar-title">
            <span>Cuero Vivo · Sistema administrativo</span>
            <strong>{sectionTitle}</strong>
          </div>
          <div className="topbar-user">
            <span className="role-badge">{role ? roleLabels[role] : "Usuario"}</span>
            <details className="user-menu">
              <summary aria-label="Abrir menú de usuario">{displayName || "Usuario"}</summary>
              <div className="user-menu-panel">
                <NavLink to="/admin/perfil" onClick={() => setMenuOpen(false)}>
                  <UserRound size={17} /> Perfil
                </NavLink>
                <button type="button" onClick={() => void handleSignOut()}>
                  <LogOut size={17} /> Cerrar sesión
                </button>
              </div>
            </details>
          </div>
        </header>
        <main className="content">
          {logoutError && <div className="alert error" role="alert">{logoutError}</div>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
