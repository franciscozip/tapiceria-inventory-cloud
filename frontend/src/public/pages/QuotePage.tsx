import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase, supabaseConfigured } from "../../lib/supabase";
import { fetchCatalogProducts, type PublicCatalogProduct } from "../catalogSupabase";
import { ArrowIcon, ButtonLink, Heading, WhatsAppIcon, WhatsAppLink } from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";

type RequestType = "RESTAURACION" | "CONSULTA_PRODUCTO" | "FABRICACION_NUEVA";

const requestLabels: Record<RequestType, string> = {
  RESTAURACION: "Restauración o retapizado de un mueble que ya tengo",
  CONSULTA_PRODUCTO: "Consulta sobre un producto del catálogo",
  FABRICACION_NUEVA: "Fabricación de un mueble nuevo",
};

export default function QuotePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get("producto");
  const [products, setProducts] = useState<PublicCatalogProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(Boolean(productId));
  const [selectedProductId, setSelectedProductId] = useState(productId ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [requestType, setRequestType] = useState<RequestType | "">("");
  const [description, setDescription] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!productId) return;
    void fetchCatalogProducts()
      .then(setProducts)
      .catch(() => setSubmitError("No pudimos cargar el producto relacionado. Puedes quitarlo e enviar la solicitud."))
      .finally(() => setLoadingProducts(false));
  }, [productId]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId),
    [products, selectedProductId],
  );

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 3) nextErrors.name = "Escribe tu nombre completo.";
    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      nextErrors.phone = "Escribe un teléfono con formato válido.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Escribe un correo válido.";
    }
    if (!requestType) nextErrors.requestType = "Selecciona el tipo de solicitud.";
    if (requestType === "RESTAURACION" && description.trim().length < 10) {
      nextErrors.description = "Describe brevemente el trabajo de restauración.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitted || submitting) return;
    if (honeypot) return;
    if (!validate()) return;
    if (!supabaseConfigured || !supabase) {
      setSubmitError("La conexión no está disponible en este momento. Inténtalo nuevamente.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    const payload = {
      nombre_cliente: name.trim(),
      telefono: phone.trim(),
      email: email.trim(),
      tipo_solicitud: requestType,
      id_producto: selectedProductId ? (Number.isNaN(Number(selectedProductId)) ? selectedProductId : Number(selectedProductId)) : null,
      descripcion: description.trim(),
    };

    const { error } = await supabase.from("solicitud_cotizacion").insert(payload);
    setSubmitting(false);
    if (error) {
      setSubmitError("No pudimos recibir tu solicitud. Conservamos lo escrito; verifica tu conexión e inténtalo nuevamente.");
      return;
    }

    setSubmitted(true);
    navigate("/cotizar/confirmacion", {
      replace: true,
      state: {
        summary: {
          name: name.trim(),
          requestType,
          productName: selectedProduct?.name,
        },
      },
    });
  };

  return (
    <div id="cotizar">
      <SiteChrome>
        <main className="quote-page">
          <section className="quote-heading">
            <div className="shell quote-heading__grid">
              <div>
                <p className="eyebrow">Cuéntanos tu proyecto</p>
                <Heading as="h1">Solicitar cotización</Heading>
              </div>
              <p>
                Comparte los detalles básicos. Después, nuestro equipo revisará la solicitud y se
                pondrá en contacto contigo.
              </p>
            </div>
          </section>

          <section className="quote-section">
            <div className="shell quote-layout">
              <form className="quote-form" noValidate onSubmit={submit}>
                <div className="quote-form__grid">
                  <label>
                    <span>Nombre completo *</span>
                    <input value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(errors.name)} />
                    {errors.name && <small className="field-error">{errors.name}</small>}
                  </label>
                  <label>
                    <span>Teléfono *</span>
                    <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" aria-invalid={Boolean(errors.phone)} />
                    {errors.phone && <small className="field-error">{errors.phone}</small>}
                  </label>
                  <label className="quote-field--wide">
                    <span>Correo (opcional)</span>
                    <input value={email} onChange={(event) => setEmail(event.target.value)} inputMode="email" type="email" aria-invalid={Boolean(errors.email)} />
                    {errors.email && <small className="field-error">{errors.email}</small>}
                  </label>
                  <fieldset className="quote-field--wide quote-types">
                    <legend>Tipo de solicitud *</legend>
                    {(Object.entries(requestLabels) as [RequestType, string][]).map(([value, label]) => (
                      <label key={value}>
                        <input
                          checked={requestType === value}
                          name="requestType"
                          onChange={() => setRequestType(value)}
                          type="radio"
                          value={value}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                    {errors.requestType && <small className="field-error">{errors.requestType}</small>}
                  </fieldset>
                  {selectedProductId && (
                    <div className="quote-related quote-field--wide">
                      <div>
                        <span>Producto relacionado</span>
                        {loadingProducts ? (
                          <strong>Cargando producto...</strong>
                        ) : (
                          <strong>{selectedProduct?.name ?? `Producto #${selectedProductId}`}</strong>
                        )}
                      </div>
                      <button type="button" onClick={() => setSelectedProductId("")}>Quitar</button>
                    </div>
                  )}
                  <label className="quote-field--wide">
                    <span>Descripción del trabajo {requestType === "RESTAURACION" ? "*" : ""}</span>
                    <textarea
                      rows={6}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      aria-invalid={Boolean(errors.description)}
                    />
                    {errors.description && <small className="field-error">{errors.description}</small>}
                  </label>
                  <label className="honeypot" aria-hidden="true">
                    Sitio web
                    <input tabIndex={-1} value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
                  </label>
                </div>

                {submitError && <div className="quote-submit-error" role="alert">{submitError}</div>}
                <button className="button button--primary quote-submit" disabled={submitting || submitted} type="submit">
                  <span>{submitting ? "Enviando..." : "Enviar solicitud"}</span>
                  <ArrowIcon />
                </button>
              </form>

              <aside className="quote-alternative">
                <p className="eyebrow">¿Prefieres conversar?</p>
                <Heading as="h2">Escríbenos por WhatsApp</Heading>
                <p>Podrás enviarnos fotos del mueble o del proyecto por WhatsApp.</p>
                <WhatsAppLink className="button button--secondary" message="Hola, quiero solicitar una cotización para un proyecto de tapicería.">
                  <WhatsAppIcon /> Escribir por WhatsApp
                </WhatsAppLink>
              </aside>
            </div>
          </section>
        </main>
      </SiteChrome>
    </div>
  );
}
