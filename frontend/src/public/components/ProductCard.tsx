import { Link } from "react-router-dom";
import type { Product } from "../data/products";
import { ArrowIcon, Heading } from "./Primitives";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className="catalog-card">
      <Link
        aria-label={`Ver detalle de ${product.name}`}
        className="catalog-card__link"
        to={`/producto/${product.id}`}
      >
        <span className="catalog-card__image">
          <img
            alt={`Fotografía de referencia: ${product.name.replace(" — referencia", "")}`}
            src={product.images[0]}
          />
          <span aria-hidden="true" className="catalog-card__arrow">
            <ArrowIcon />
          </span>
        </span>
        <Heading as="h3">{product.name}</Heading>
      </Link>
    </article>
  );
}
