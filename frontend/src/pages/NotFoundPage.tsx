import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="standalone-shell">
      <section className="standalone-card state-card">
        <img className="brand-logo standalone-logo" src="/cuero-vivo-logo.jpg" alt="Cuero Vivo" />
        <p className="eyebrow">Sistema administrativo</p>
        <h1>Página no encontrada</h1>
        <p className="muted">La dirección que buscas no está disponible.</p>
        <Link className="primary-button button-link" to="/admin">Volver al dashboard</Link>
      </section>
    </main>
  );
}
