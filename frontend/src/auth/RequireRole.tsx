import { Navigate, Outlet } from "react-router-dom";
import { useAuth, type AppRole } from "./AuthContext";
import type { ReactNode } from "react";

interface Props {
  roles?: AppRole[];
  children?: ReactNode;
}

export default function RequireRole({ roles, children }: Props) {
  const { session, role, loading, accessDenied, profileError, refreshProfile } = useAuth();
  if (loading) return <div className="loading-page" role="status">Cargando sesión...</div>;
  if (accessDenied) return <Navigate to="/admin/acceso-denegado" replace />;
  if (!session) return <Navigate to="/admin/login" replace />;
  if (profileError) {
    return (
      <main className="standalone-state">
        <section className="state-card">
          <h1>No pudimos verificar tu acceso</h1>
          <p>{profileError}</p>
          <button className="primary-button" type="button" onClick={refreshProfile}>Reintentar</button>
        </section>
      </main>
    );
  }
  if (!role) return <div className="loading-page" role="status">Verificando acceso...</div>;
  if (roles && !roles.includes(role)) return <Navigate to="/admin/acceso-denegado" replace />;
  return children ? <>{children}</> : <Outlet />;
}
