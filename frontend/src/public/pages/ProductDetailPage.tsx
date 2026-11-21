import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import {
  ArrowIcon,
  ButtonLink,
  Heading,
  WhatsAppIcon,
  WhatsAppLink,
} from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";
import { products, type Product, type ProductDetails } from "../data/products";

const detailLabels: Record<keyof ProductDetails, string> = {
  materials: "Materiales",
  finishes: "Acabados",
  colors: "Colores",
  dimensions: "Dimensiones",
  variants: "Variantes",
};

function ProductSkeleton() {
  return (
    <main aria-busy="true" aria-label="Cargando producto" className="product-detail">
      <div className="shell">
        <div className="detail-skeleton__crumb skeleton" />
        <div className="detail-layout">
          <div className="detail-skeleton__image skeleton" />
          <div className="detail-skeleton__copy">
            <div className="detail-skeleton__eyebrow skeleton" />
            <div className="detail-skeleton__title skeleton" />
            <div className="detail-skeleton__line skeleton" />
            <div className="detail-skeleton__line detail-skeleton__line--short skeleton" />
            <div className="detail-skeleton__button skeleton" />
          </div>
        </div>
      </div>
    </main>
  );
}

function DetailState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: "retry" | "catalog";
}) {
  return (
    <main className="detail-state">
      <div className="shell detail-state__panel" role={action === "retry" ? "alert" : "status"}>
        <span aria-hidden="true">CV</span>
        <Heading as="h1">{title}</Heading>
        <p>{description}</p>
        {action === "retry" ? (
          <button className="button button--primary" onClick={() => window.location.reload()}>
            <span>Reintentar</span>
            <ArrowIcon />
          </button>
        ) : (
          <ButtonLink to="/catalogo">Volver al catálogo</ButtonLink>
        )}
      </div>
    </main>
  );
}

function ProductContent({ product }: { product: Product }) {
  const [selectedImage, setSelectedImage] = useState(product.images[0]);
  const related = useMemo(
    () =>
      products
        .filter((item) => item.category === product.category && item.id !== product.id)
        .sort((a, b) => a.order - b.order)
        .slice(0, 4),
    [product],
  );
  const details = Object.entries(product.details ?? {}).filter((entry) => Boolean(entry[1])) as [
    keyof ProductDetails,
    string,
  ][];
  const simpleName = product.name.replace(" — referencia", "");

  useEffect(() => {
    setSelectedImage(product.images[0]);
  }, [product]);

  return (
    <main className="product-detail">
      <div className="shell">
        <nav aria-label="Ruta de navegación" className="breadcrumbs">
          <div className="breadcrumbs__trail">
            <Link to="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <Link to="/catalogo">Catálogo</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{product.name}</span>
          </div>
          <Link className="back-catalog" to="/catalogo">
            <ArrowIcon back /> Volver al catálogo
          </Link>
        </nav>

        <section className="detail-layout">
          <div className="product-gallery">
            <figure className="product-main-image">
              <img alt={`Fotografía de referencia de ${simpleName}`} src={selectedImage} />
              <figcaption>Imagen provisional de referencia</figcaption>
            </figure>
            {product.images.length > 1 && (
              <div aria-label="Seleccionar fotografía" className="product-thumbnails" role="group">
                {product.images.map((image, index) => (
                  <button
                    aria-label={`Ver fotografía ${index + 1} de ${simpleName}`}
                    aria-pressed={selectedImage === image}
                    className={selectedImage === image ? "is-selected" : ""}
                    key={image}
                    onClick={() => setSelectedImage(image)}
                    type="button"
                  >
                    <img alt="" src={image} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-copy">
            <p className="eyebrow">Referencia de catálogo · {product.category}</p>
            <Heading as="h1">{product.name}</Heading>
            <p className="provisional-note">Contenido provisional para referencia visual.</p>
            <p className="product-description">{product.description}</p>

            {details.length > 0 && (
              <dl className="product-specs">
                {details.map(([key, value]) => (
                  <div key={key}>
                    <dt>{detailLabels[key]}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="product-actions">
              <ButtonLink
                title="Destino provisional: P05 aún no está implementada"
                to={`/cotizar?producto=${product.id}`}
              >
                Solicitar cotización
              </ButtonLink>
              <WhatsAppLink
                className="button button--secondary product-whatsapp"
                message={`Hola, quiero consultar por ${simpleName}, visto en el catálogo de Cuero Vivo.`}
              >
                <WhatsAppIcon />
                <span>Contactar por WhatsApp</span>
              </WhatsAppLink>
              <small>P05 está pendiente; el producto quedará enviado como referencia.</small>
            </div>
          </div>
        </section>
      </div>

      {related.length > 0 && (
        <section className="related-products">
          <div className="shell">
            <div className="related-heading">
              <div>
                <p className="eyebrow">Más referencias para explorar</p>
                <Heading>Productos relacionados</Heading>
              </div>
              <ButtonLink to="/catalogo" variant="text">Ver catálogo completo</ButtonLink>
            </div>
            <div className="catalog-grid related-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const product = products.find((item) => item.id === id);
  const previewState = searchParams.get("estado");

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = product ? `${product.name} | Cuero Vivo` : "Producto no encontrado | Cuero Vivo";
  }, [product]);

  return (
    <SiteChrome>
      {previewState === "carga" ? (
        <ProductSkeleton />
      ) : previewState === "error" ? (
        <DetailState
          action="retry"
          description="No pudimos cargar la información en este momento. Revisa tu conexión e inténtalo nuevamente."
          title="Algo salió mal"
        />
      ) : product ? (
        <ProductContent product={product} />
      ) : (
        <DetailState
          action="catalog"
          description="La referencia que buscas no existe o ya no está disponible en este catálogo provisional."
          title="Producto no encontrado"
        />
      )}
    </SiteChrome>
  );
}
