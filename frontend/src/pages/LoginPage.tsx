import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { useAuth, supabaseConfigured } from "../auth/AuthContext";

export default function LoginPage() {
  const { session, accessDenied, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (accessDenied) return <Navigate to="/admin/acceso-denegado" replace />;
  if (session) return <Navigate to="/admin/dashboard" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (!password) {
      setError("Ingresa tu contraseña.");
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (caught) {
      if (caught instanceof Error && caught.message.includes("no está configurada")) {
        setError(caught.message);
      } else if (caught instanceof Error && /fetch|network|conexión/i.test(`${caught.name} ${caught.message}`)) {
        setError("No fue posible conectar con el servicio de autenticación. Intenta de nuevo.");
      } else {
        setError("Correo o contraseña incorrectos.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell admin-login-shell">
      <section className="login-brand">
        <img className="brand-logo login-logo" src="/cuero-vivo-logo.jpg" alt="" />
        <div>
          <p>Administración interna</p>
          <h1>Cuero Vivo</h1>
        </div>
      </section>
      <section className="login-card">
        <p className="eyebrow">Sistema administrativo</p>
        <h2>Iniciar sesión</h2>
        <p className="muted">Accede con tu cuenta autorizada.</p>
        {!supabaseConfigured && (
          <div className="alert warning">Falta configurar la conexión de Supabase en el entorno del frontend.</div>
        )}
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={submit} noValidate>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Contraseña</label>
          <div className="password-field">
            <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button type="button" className="icon-button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button className="primary-button" type="submit" disabled={loading || !supabaseConfigured}>
            <LogIn size={18} />
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
          <Link className="text-link recovery-link" to="/admin/recuperar-contrasena">Recuperar contraseña</Link>
        </form>
      </section>
    </main>
  );
}
