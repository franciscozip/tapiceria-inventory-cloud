import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ButtonLink, WhatsAppIcon, WhatsAppLink } from "./Primitives";

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const catalogActive = pathname.startsWith("/catalogo") || pathname.startsWith("/producto");

  useEffect(() => {
    const close = () => setMenuOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, []);

  return (
    <header className="site-header">
      <div className="header-inner shell">
        <Link aria-label="Cuero Vivo, inicio" className="brand" to="/">
          <img src="/cuero-vivo-logo.jpg" alt="" />
          <span>
            <strong>Cuero Vivo</strong>
            <small>Tapicería & mobiliario</small>
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className={`main-nav ${menuOpen ? "is-open" : ""}`}
        >
          <Link
            className={`nav-link ${pathname === "/" ? "is-active" : ""}`}
            onClick={() => setMenuOpen(false)}
            to="/"
          >
            Inicio
          </Link>
          <Link
            className={`nav-link ${catalogActive ? "is-active" : ""}`}
            onClick={() => setMenuOpen(false)}
            to="/catalogo"
          >
            Catálogo
          </Link>
          <Link className="nav-link" onClick={() => setMenuOpen(false)} to="/#servicios">
            Servicios
          </Link>
          <WhatsAppLink className="nav-whatsapp">
            <WhatsAppIcon /> WhatsApp
          </WhatsAppLink>
          <ButtonLink
            className="nav-quote"
            title="Destino provisional: flujo de cotización pendiente"
            to="/cotizar"
          >
            Solicitar cotización
          </ButtonLink>
        </nav>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          className="menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          type="button"
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-main">
        <div className="footer-brand">
          <Link aria-label="Cuero Vivo, inicio" className="brand brand--footer" to="/">
            <img src="/cuero-vivo-logo.jpg" alt="" />
            <span>
              <strong>Cuero Vivo</strong>
              <small>Tapicería & mobiliario</small>
            </span>
          </Link>
          <p>Restauración, retapizado y mobiliario con una mirada artesanal.</p>
        </div>
        <div className="footer-links">
          <div>
            <strong>Explorar</strong>
            <Link to="/">Inicio</Link>
            <Link to="/catalogo">Catálogo</Link>
            <Link to="/#servicios">Servicios</Link>
          </div>
          <div>
            <strong>Contacto</strong>
            <Link title="Destino provisional: flujo de cotización pendiente" to="/cotizar">
              Solicitar cotización
            </Link>
            <WhatsAppLink className="">WhatsApp</WhatsAppLink>
            <Link to="/admin/login">Acceso del personal</Link>
          </div>
        </div>
      </div>
      <div className="shell footer-bottom">
        <p>© {new Date().getFullYear()} Cuero Vivo</p>
        <p>Hecho con oficio, pensado para durar.</p>
      </div>
    </footer>
  );
}

export function FloatingWhatsApp() {
  return (
    <WhatsAppLink
      className="floating-whatsapp"
      label="Contactar por WhatsApp"
      message="Hola, quiero conversar con Cuero Vivo."
    >
      <WhatsAppIcon />
      <span>WhatsApp</span>
    </WhatsAppLink>
  );
}

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
