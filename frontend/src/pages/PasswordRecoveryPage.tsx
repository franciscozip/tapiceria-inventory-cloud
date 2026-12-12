import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase, supabaseConfigured } from "../lib/supabase";

export default function PasswordRecoveryPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSent(false);
    if (!supabase) {
      setError("La conexión de recuperación no está configurada.");
      return;
    }

    setLoading(true);
    try {
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(email);
      if (requestError) throw requestError;
      setSent(true);
    } catch {
      setError("No fue posible procesar la solicitud. Comprueba la conexión e inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="standalone-shell">
      <section className="standalone-card">
        <img className="brand-logo standalone-logo" src="/cuero-vivo-logo.jpg" alt="Cuero Vivo" />
        <p className="eyebrow">Sistema administrativo</p>
        <h1>Recuperar contraseña</h1>
        <p className="muted">Ingresa tu correo y, si corresponde, recibirás instrucciones para recuperar el acceso.</p>
        {!supabaseConfigured && <div className="alert warning">La conexión con Supabase no está configurada.</div>}
        {error && <div className="alert error" role="alert">{error}</div>}
        {sent && <div className="alert success" role="status">Si el correo está registrado, recibirás instrucciones para recuperar tu contraseña.</div>}
        <form onSubmit={submit}>
          <label htmlFor="recovery-email">Correo electrónico</label>
          <input
            id="recovery-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <button className="primary-button" type="submit" disabled={loading || !supabaseConfigured}>
            {loading ? "Enviando..." : "Solicitar recuperación"}
          </button>
        </form>
        <Link className="text-link standalone-link" to="/admin/login">Volver al inicio de sesión</Link>
      </section>
    </main>
  );
}
