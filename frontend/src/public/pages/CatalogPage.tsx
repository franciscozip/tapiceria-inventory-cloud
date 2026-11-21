import { useMemo, useState } from "react";
import ProductCard from "../components/ProductCard";
import { ArrowIcon, ButtonLink, Heading, WhatsAppIcon, WhatsAppLink } from "../components/Primitives";
import SiteChrome from "../components/SiteChrome";
import { categories, products, type CategoryFilter } from "../data/products";

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M7 7l10 10M17 7 7 17" />
    </svg>
  );
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function CatalogPage() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("Todos");
  const [search, setSearch] = useState("");

  const filteredProducts = useMemo(() => {
    const query = normalize(search.trim());
    return products
      .filter((product) => {
        const matchesCategory =
          selectedCategory === "Todos" || product.category === selectedCategory;
        return matchesCategory && (!query || normalize(product.name).includes(query));
      })
      .sort((a, b) => a.order - b.order);
  }, [search, selectedCategory]);

  const filtersActive = selectedCategory !== "Todos" || search.trim() !== "";
  const clearFilters = () => {
    setSelectedCategory("Todos");
    setSearch("");
  };

  return (
    <div id="catalogo">
      <SiteChrome>
        <main>
          <section className="catalog-intro">
            <div className="shell catalog-intro__grid">
              <div>
                <p className="eyebrow">Piezas para nuevos espacios</p>
                <Heading as="h1">Nuestro catálogo</Heading>
              </div>
              <p>
                Explora una selección visual de muebles y encuentra una pieza para inspirar tu
                próximo espacio.
              </p>
            </div>
          </section>

          <section aria-label="Catálogo de muebles" className="catalog-section">
            <div className="shell">
              <div className="catalog-tools">
                <div className="category-area">
                  <div className="category-heading">
                    <span>Categorías de muestra</span>
                    {filtersActive && (
                      <button className="clear-filters" onClick={clearFilters} type="button">
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                  <div aria-label="Filtrar por categoría" className="category-scroll" role="group">
                    {categories.map((category) => (
                      <button
                        aria-pressed={selectedCategory === category}
                        className={`category-chip ${
                          selectedCategory === category ? "is-selected" : ""
                        }`}
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        type="button"
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="search-field">
                  <span className="sr-only">Buscar por nombre de producto</span>
                  <SearchIcon />
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar por nombre"
                    type="search"
                    value={search}
                  />
                  {search && (
                    <button
                      aria-label="Limpiar búsqueda"
                      className="search-clear"
                      onClick={() => setSearch("")}
                      type="button"
                    >
                      <CloseIcon />
                    </button>
                  )}
                </label>
              </div>

              <div aria-live="polite" className="catalog-meta">
                <p>
                  {filteredProducts.length} {filteredProducts.length === 1 ? "pieza" : "piezas"}
                </p>
                <p>Imágenes y nombres provisionales para referencia visual</p>
              </div>

              {filteredProducts.length ? (
                <div className="catalog-grid">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <div className="catalog-empty" role="status">
                  <span aria-hidden="true">CV</span>
                  <Heading>No encontramos productos con esos criterios</Heading>
                  <p>Prueba con otro nombre o vuelve a consultar todas las categorías.</p>
                  <button className="button button--primary" onClick={clearFilters} type="button">
                    <span>Limpiar filtros</span>
                    <ArrowIcon />
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="catalog-cta">
            <div className="shell cta-panel">
              <div aria-hidden="true" className="cta-mark">CV</div>
              <div className="cta-copy">
                <p className="eyebrow eyebrow--light">Una pieza, muchas posibilidades</p>
                <Heading>¿Buscas un mueble o quieres renovar el tuyo?</Heading>
                <p>Cuéntanos tu idea y conversemos sobre la mejor forma de darle vida.</p>
              </div>
              <div className="cta-actions">
                <ButtonLink
                  title="Destino provisional: flujo de cotización pendiente"
                  to="/cotizar"
                  variant="light"
                >
                  Solicitar cotización
                </ButtonLink>
                <WhatsAppLink className="whatsapp-link">
                  <WhatsAppIcon /> Escribir por WhatsApp
                </WhatsAppLink>
              </div>
            </div>
          </section>
        </main>
      </SiteChrome>
    </div>
  );
}
