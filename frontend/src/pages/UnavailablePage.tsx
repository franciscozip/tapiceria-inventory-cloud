export default function UnavailablePage({ title }: { title: string }) {
  return (
    <div>
      <section className="page-heading"><div><p>Módulo</p><h1>{title}</h1></div></section>
      <section className="panel empty-state"><div className="empty-icon"><img src="/cuero-vivo-logo.jpg" alt="" /></div><h2>En desarrollo</h2><p>Este módulo estará disponible después de verificar sus datos y contratos de API.</p></section>
    </div>
  );
}
