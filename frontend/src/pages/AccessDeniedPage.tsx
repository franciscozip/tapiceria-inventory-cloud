import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function AccessDeniedPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const returnToLogin = async () => {
    setError("");
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch {
      setError("No fue posible cerrar sesión. Intenta de nuevo.");
    }
  };

  return (
    <main className="standalone-shell">
      <section className="standalone-card state-card">
        <img className="brand-logo standalone-logo" src="/cuero-vivo-logo.jpg" alt="Cuero Vivo" />
        <p className="eyebrow">Sistema administrativo</p>
        <h1>Acceso denegado</h1>
        <p className="muted">Tu cuenta no está activa o no tiene permisos para ingresar al sistema administrativo.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button className="primary-button" type="button" onClick={() => void returnToLogin()}>Volver al inicio de sesión</button>
      </section>
    </main>
  );
}
