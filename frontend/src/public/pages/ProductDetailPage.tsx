import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import {
  ArrowIcon,
  ButtonLink,
  Heading,
  WhatsAppIcon,
  WhatsAppLink,
} from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";
import { supabaseConfigured } from "../../lib/supabase";
import { fetchCatalogProducts, fetchProductById, fetchProductGallery, type PublicCatalogProduct } from "../catalogSupabase";
import type { ProductDetails } from "../data/products";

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

function ProductContent({
  product,
  gallery,
  related,
}: {
  product: PublicCatalogProduct;
  gallery: string[];
  related: PublicCatalogProduct[];
}) {
  const [selectedImage, setSelectedImage] = useState(gallery[0] ?? product.images[0]);
  const images = gallery.length ? gallery : product.images;
  const details = Object.entries(product.details ?? {}).filter((entry) => Boolean(entry[1])) as [
    keyof ProductDetails,
    string,
  ][];
  const simpleName = product.name.replace(" — referencia", "").replace(" (demo)", "");

  useEffect(() => {
    setSelectedImage(images[0] ?? "");
  }, [product, images]);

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
              {selectedImage ? (
                <img alt={`Fotografía de ${simpleName}`} src={selectedImage} />
              ) : (
                <div className="product-no-image">Imagen no disponible</div>
              )}
              <figcaption>{supabaseConfigured ? "Galería del producto" : "Imagen (demo)"}</figcaption>
            </figure>
            {images.length > 1 && (
              <div aria-label="Seleccionar fotografía" className="product-thumbnails" role="group">
                {images.map((image, index) => (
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
            {!supabaseConfigured && <p className="provisional-note">Contenido provisional (demo).</p>}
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
  const [product, setProduct] = useState<PublicCatalogProduct | null>(null);
  const [gallery, setGallery] = useState<string[]>([]);
  const [related, setRelated] = useState<PublicCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const [loadedProduct, loadedGallery, catalog] = await Promise.all([
        fetchProductById(id),
        fetchProductGallery(id),
        fetchCatalogProducts(),
      ]);
      setProduct(loadedProduct);
      setGallery(loadedGallery);
      setRelated(
        loadedProduct
          ? catalog
              .filter((item) => item.category === loadedProduct.category && item.id !== loadedProduct.id)
              .sort((a, b) => a.order - b.order)
              .slice(0, 4)
          : [],
      );
    } catch {
      setError("No pudimos cargar la información en este momento. Revisa tu conexión e inténtalo nuevamente.");
      setProduct(null);
      setGallery([]);
      setRelated([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    void load();
  }, [load]);

  useEffect(() => {
    document.title = product ? `${product.name} | Cuero Vivo` : "Producto no encontrado | Cuero Vivo";
  }, [product]);

  return (
    <SiteChrome>
      {loading ? (
        <ProductSkeleton />
      ) : error ? (
        <DetailState
          action="retry"
          description={error}
          title="Algo salió mal"
        />
      ) : product ? (
        <ProductContent product={product} gallery={gallery} related={related} />
      ) : (
        <DetailState
          action="catalog"
          description="La referencia que buscas no existe o ya no está disponible en el catálogo."
          title="Producto no encontrado"
        />
      )}
    </SiteChrome>
  );
}
