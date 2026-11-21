import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, useSearchParams } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import RequireRole from "./auth/RequireRole";
import LoginPage from "./pages/LoginPage";
import PasswordRecoveryPage from "./pages/PasswordRecoveryPage";
import AccessDeniedPage from "./pages/AccessDeniedPage";
import NotFoundPage from "./pages/NotFoundPage";
import DashboardPage from "./pages/DashboardPage";
import EmployeesPage from "./pages/EmployeesPage";
import MaterialsPage from "./pages/MaterialsPage";
import SuppliersPage from "./pages/SuppliersPage";
import WorkOrdersPage from "./pages/WorkOrdersPage";
import ProfilePage from "./pages/ProfilePage";
import UnavailablePage from "./pages/UnavailablePage";
import QuoteRequestsPage from "./pages/QuoteRequestsPage";
import CatalogPage from "./public/pages/CatalogPage";
import HomePage from "./public/pages/HomePage";
import ProductDetailPage from "./public/pages/ProductDetailPage";
import "./public/styles/home.css";
import "./public/styles/index.css";

const InventoryPage = lazy(() => import("./pages/InventoryPage"));
const InventoryCreatePage = lazy(() => import("./pages/InventoryCreatePage"));
const InventoryEditPage = lazy(() => import("./pages/InventoryEditPage"));
const InventoryDetailPage = lazy(() => import("./pages/InventoryDetailPage"));
const InventoryMovementsPage = lazy(() => import("./pages/InventoryMovementsPage"));

const staffRoles = ["admin", "bodega", "supervisor"] as const;

function PublicSite({ children }: { children: ReactNode }) {
  return <div className="public-site">{children}</div>;
}

function QuotePlaceholder() {
  const [searchParams] = useSearchParams();
  const productId = searchParams.get("producto");

  return (
    <Navigate
      replace
      to={productId ? `/producto/${productId}?cotizacion=pendiente` : "/catalogo"}
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicSite><HomePage /></PublicSite>} />
      <Route path="/catalogo" element={<PublicSite><CatalogPage /></PublicSite>} />
      <Route path="/producto/:id" element={<PublicSite><ProductDetailPage /></PublicSite>} />
      <Route path="/cotizar" element={<QuotePlaceholder />} />
      <Route path="/cotizacion" element={<QuotePlaceholder />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin/recuperar-contrasena" element={<PasswordRecoveryPage />} />
      <Route path="/admin/acceso-denegado" element={<AccessDeniedPage />} />
      <Route
        path="/admin"
        element={<RequireRole roles={[...staffRoles]} />}
      >
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="perfil" element={<ProfilePage />} />
          <Route path="empleados" element={<RequireRole roles={["admin"]}><EmployeesPage /></RequireRole>} />
          <Route path="inventario" element={<RequireRole roles={["admin", "bodega", "supervisor"]}><Suspense fallback={<div className="loading-page" role="status">Cargando inventario...</div>}><InventoryPage /></Suspense></RequireRole>} />
          <Route path="inventario/nuevo" element={<RequireRole roles={["admin", "bodega"]}><Suspense fallback={<div className="loading-page" role="status">Cargando formulario...</div>}><InventoryCreatePage /></Suspense></RequireRole>} />
          <Route path="inventario/movimientos" element={<RequireRole roles={["admin", "bodega", "supervisor"]}><Suspense fallback={<div className="loading-page" role="status">Cargando movimientos...</div>}><InventoryMovementsPage /></Suspense></RequireRole>} />
          <Route path="inventario/:id/editar" element={<RequireRole roles={["admin", "bodega"]}><Suspense fallback={<div className="loading-page" role="status">Cargando artículo...</div>}><InventoryEditPage /></Suspense></RequireRole>} />
          <Route path="inventario/:id" element={<RequireRole roles={["admin", "bodega", "supervisor"]}><Suspense fallback={<div className="loading-page" role="status">Cargando detalle...</div>}><InventoryDetailPage /></Suspense></RequireRole>} />
          <Route path="materiales" element={<RequireRole roles={["admin", "bodega"]}><MaterialsPage /></RequireRole>} />
          <Route path="proveedores" element={<RequireRole roles={["admin", "bodega"]}><SuppliersPage /></RequireRole>} />
          <Route path="ordenes" element={<RequireRole roles={["admin", "bodega", "supervisor"]}><WorkOrdersPage /></RequireRole>} />
          <Route path="ordenes/nueva" element={<RequireRole roles={["admin", "supervisor"]}><WorkOrdersPage /></RequireRole>} />
          <Route path="ordenes/:id" element={<RequireRole roles={["admin", "bodega", "supervisor"]}><WorkOrdersPage /></RequireRole>} />
          <Route path="ordenes/:id/editar" element={<RequireRole roles={["admin", "supervisor"]}><WorkOrdersPage /></RequireRole>} />
          <Route path="solicitudes-cotizacion" element={<RequireRole roles={["admin", "supervisor"]}><QuoteRequestsPage /></RequireRole>} />
          <Route path="asistente" element={<RequireRole roles={["admin"]}><UnavailablePage title="Asistente de IA" /></RequireRole>} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
