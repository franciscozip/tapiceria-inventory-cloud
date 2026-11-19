import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { ReactNode } from "react";

interface Props {
  roles?: Array<"admin" | "supervisor" | "bodega">;
  children?: ReactNode;
}

export default function ProtectedRoute({ roles, children }: Props) {
  const { session, role, loading, roleLoading } = useAuth();
  if (loading || (session && roleLoading)) return <div className="loading-page">Cargando sesión...</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (roles && (!role || !roles.includes(role))) return <Navigate to="/dashboard" replace />;
  return children ? <>{children}</> : <Outlet />;
}
