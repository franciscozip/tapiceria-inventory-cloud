import { Navigate, useLocation } from "react-router-dom";
import { ButtonLink, Heading, WhatsAppIcon, WhatsAppLink } from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";

type Summary = {
  name: string;
  requestType: "RESTAURACION" | "CONSULTA_PRODUCTO" | "FABRICACION_NUEVA";
  productName?: string;
};

const labels: Record<Summary["requestType"], string> = {
  RESTAURACION: "Restauración o retapizado",
  CONSULTA_PRODUCTO: "Consulta sobre un producto",
  FABRICACION_NUEVA: "Fabricación de un mueble nuevo",
};

export default function QuoteConfirmationPage() {
  const location = useLocation();
  const summary = (location.state as { summary?: Summary } | null)?.summary;
  if (!summary) return <Navigate replace to="/" />;

  return (
    <div id="confirmacion">
      <SiteChrome>
        <main className="quote-confirmation">
          <section className="shell confirmation-panel" aria-live="polite">
            <span className="confirmation-mark" aria-hidden="true">CV</span>
            <p className="eyebrow">Solicitud enviada</p>
            <Heading as="h1">Tu solicitud fue recibida</Heading>
            <dl>
              <div><dt>Nombre</dt><dd>{summary.name}</dd></div>
              <div><dt>Tipo de solicitud</dt><dd>{labels[summary.requestType]}</dd></div>
              {summary.productName && <div><dt>Producto</dt><dd>{summary.productName}</dd></div>}
            </dl>
            <p className="confirmation-next">Nos pondremos en contacto contigo.</p>
            <div className="confirmation-actions">
              <ButtonLink to="/" variant="secondary">Ir a Inicio</ButtonLink>
              <ButtonLink to="/catalogo">Ver catálogo</ButtonLink>
              <WhatsAppLink className="button button--secondary" message="Hola, acabo de enviar una solicitud de cotización.">
                <WhatsAppIcon /> Escribir por WhatsApp
              </WhatsAppLink>
            </div>
          </section>
        </main>
      </SiteChrome>
    </div>
  );
}
