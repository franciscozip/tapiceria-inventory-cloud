import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ButtonLink, Heading } from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";
import { fetchFeaturedProducts, type PublicCatalogProduct } from "../catalogSupabase";

const photos = {
  hero: "https://images.unsplash.com/photo-1631869404868-2ae8de2e7264?auto=format&fit=crop&w=1400&q=85",
  restoration:
    "https://images.unsplash.com/photo-1682718619781-252f23e21132?auto=format&fit=crop&w=1200&q=85",
  newFurniture:
    "https://images.unsplash.com/photo-1704697475962-d5a4aeea2dc8?auto=format&fit=crop&w=1200&q=85",
  texture:
    "https://images.unsplash.com/photo-1635763122529-fb38c52a8160?auto=format&fit=crop&w=1000&q=85",
  craft:
    "https://images.unsplash.com/photo-1789654499278-0ad599c8c241?auto=format&fit=crop&w=1000&q=85",
};

export default function HomePage() {
  const [featured, setFeatured] = useState<PublicCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setFeatured(await fetchFeaturedProducts());
    } catch {
      setError("No pudimos cargar las piezas destacadas. Revisa tu conexión e inténtalo nuevamente.");
      setFeatured([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div id="inicio">
      <SiteChrome>
        <main>
          <section className="hero">
            <div className="shell hero-grid">
              <div className="hero-copy">
                <p className="eyebrow">Restauración · Retapizado · Muebles nuevos</p>
                <Heading as="h1">
                  Volvemos a dar <em>vida</em> a tus muebles
                </Heading>
                <p className="hero-lead">
                  Recuperamos las piezas que forman parte de tu historia con oficio, materiales
                  elegidos y atención en cada detalle.
                </p>
                <div className="hero-actions">
                  <ButtonLink to="/cotizar">
                    Cotizar restauración
                  </ButtonLink>
                  <ButtonLink to="/catalogo" variant="secondary">Explorar catálogo</ButtonLink>
                </div>
                <div className="hero-note">
                  <span aria-hidden="true" />
                  <p>Evaluamos cada pieza de forma personalizada</p>
                </div>
              </div>
              <figure className="hero-visual">
                <div className="hero-image-wrap">
                  <img
                    alt="Dos butacas de cuero marrón en un ambiente cálido"
                    src={photos.hero}
                  />
                </div>
                <figcaption>Fotografía de referencia</figcaption>
                <span aria-hidden="true" className="hero-stitch" />
              </figure>
            </div>
          </section>

          <section className="services section" id="servicios">
            <div className="shell">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Lo que hacemos</p>
                  <Heading>Oficio que transforma</Heading>
                </div>
                <p>
                  Desde una pieza con historia hasta un mueble nuevo, trabajamos cada proyecto con
                  una mirada cuidadosa y personal.
                </p>
              </div>

              <div className="service-feature">
                <figure className="service-image">
                  <img
                    alt="Artesano trabajando en la restauración de una silla de cuero"
                    src={photos.restoration}
                  />
                  <figcaption>Imagen de referencia</figcaption>
                </figure>
                <div className="service-copy">
                  <span className="service-number">01</span>
                  <p className="eyebrow">Nuestro servicio principal</p>
                  <Heading as="h3">Restauración y retapizado</Heading>
                  <p>
                    Renovamos sillones, sillas y piezas especiales respetando su carácter. Revisamos
                    estructura, relleno y tapizado para proponer una transformación adecuada.
                  </p>
                  <ul>
                    <li>Evaluación personalizada de la pieza</li>
                    <li>Selección de telas y acabados</li>
                    <li>Trabajo artesanal en cada etapa</li>
                  </ul>
                  <ButtonLink to="/cotizar">
                    Cotizar restauración
                  </ButtonLink>
                </div>
              </div>

              <div className="service-feature service-feature--reverse">
                <figure className="service-image">
                  <img
                    alt="Silla de diseño junto a una lámpara en un interior sobrio"
                    src={photos.newFurniture}
                  />
                  <figcaption>Imagen de referencia</figcaption>
                </figure>
                <div className="service-copy">
                  <span className="service-number">02</span>
                  <p className="eyebrow">Diseño para nuevos espacios</p>
                  <Heading as="h3">Muebles nuevos</Heading>
                  <p>
                    Piezas pensadas para habitar y durar, donde se encuentran proporción, comodidad
                    y materiales nobles.
                  </p>
                  <ButtonLink to="/catalogo" variant="secondary">Ver catálogo</ButtonLink>
                </div>
              </div>
            </div>
          </section>

          <section className="featured section">
            <div className="shell">
              <div className="section-heading section-heading--compact">
                <div>
                  <p className="eyebrow">Selección de mobiliario</p>
                  <Heading>Piezas destacadas</Heading>
                </div>
                <ButtonLink to="/catalogo" variant="text">Ver catálogo completo</ButtonLink>
              </div>
              <div className="product-grid">
                {loading && [1, 2, 3, 4].map((item) => (
                  <article className="product-card" key={item} aria-hidden="true">
                    <div className="product-image skeleton" />
                    <div className="product-info"><div className="detail-skeleton__line skeleton" /></div>
                  </article>
                ))}
                {!loading && error && (
                  <div className="catalog-empty featured-error" role="alert">
                    <Heading as="h3">No pudimos cargar los destacados</Heading>
                    <p>{error}</p>
                    <button className="button button--primary" type="button" onClick={() => void load()}>
                      <span>Reintentar</span>
                    </button>
                  </div>
                )}
                {!loading && !error && featured.length === 0 && (
                  <div className="catalog-empty" role="status">
                    <Heading as="h3">Aún no hay piezas destacadas</Heading>
                  </div>
                )}
                {!loading && !error && featured.map((product, index) => (
                  <article className="product-card" key={product.id}>
                    <Link
                      aria-label={`Ver detalle de ${product.name}`}
                      className="product-image"
                      to={`/producto/${product.id}`}
                    >
                      <img alt={`Fotografía de referencia de ${product.name}`} src={product.images[0]} />
                      <span>0{index + 1}</span>
                    </Link>
                    <div className="product-info">
                      <Heading as="h3">{product.name}</Heading>
                      <ButtonLink to={`/producto/${product.id}`} variant="text">Ver detalle</ButtonLink>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="craft section">
            <div className="shell craft-grid">
              <div className="craft-copy">
                <p className="eyebrow eyebrow--light">Materiales & oficio</p>
                <Heading>El detalle se nota.<br />El cuidado se siente.</Heading>
                <p>
                  Cada costura, encuentro y textura aporta a la vida de una pieza. Nuestro proceso
                  combina precisión manual con una selección consciente de materiales y acabados.
                </p>
                <div className="craft-points">
                  <div><span>01</span><p>Texturas elegidas para cada uso</p></div>
                  <div><span>02</span><p>Terminaciones hechas con atención</p></div>
                </div>
              </div>
              <div className="craft-gallery">
                <figure className="craft-image craft-image--large">
                  <img alt="Detalle de tapizado y brazo de madera de una silla" src={photos.texture} />
                  <figcaption>Texturas</figcaption>
                </figure>
                <figure className="craft-image craft-image--small">
                  <img alt="Detalle de ensamble de madera y textiles" src={photos.craft} />
                  <figcaption>Acabados</figcaption>
                </figure>
              </div>
            </div>
          </section>
        </main>
      </SiteChrome>
    </div>
  );
}
