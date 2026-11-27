import { supabase, supabaseConfigured } from "../lib/supabase";
import { products as fallbackProducts, type Product } from "./data/products";

export type PublicCatalogProduct = Product;

function catalogFallback(): Product[] {
  return fallbackProducts.map((product) => ({
    ...product,
    name: `${product.name.replace(" — referencia", "")} (demo)`,
  }));
}

export async function fetchFeaturedProducts(): Promise<PublicCatalogProduct[]> {
  if (!supabaseConfigured || !supabase) {
    return catalogFallback()
      .filter((product) => product.featured)
      .slice(0, 4);
  }

  const { data, error } = await supabase
    .from("v_catalogo_publico")
    .select("id_producto,nombre,descripcion,categoria,imagen_principal,destacado,orden_catalogo")
    .eq("destacado", true);

  if (error) throw error;

  return (data ?? []).map(mapCatalogRow).slice(0, 4);
}

export async function fetchCatalogProducts(): Promise<PublicCatalogProduct[]> {
  if (!supabaseConfigured || !supabase) return catalogFallback();

  const { data, error } = await supabase
    .from("v_catalogo_publico")
    .select("id_producto,nombre,descripcion,categoria,imagen_principal,destacado,orden_catalogo");

  if (error) throw error;

  return (data ?? [])
    .map(mapCatalogRow)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);
}

export async function fetchProductById(id: string): Promise<PublicCatalogProduct | null> {
  if (!supabaseConfigured || !supabase) {
    return catalogFallback().find((product) => product.id === id) ?? null;
  }

  const { data, error } = await supabase
    .from("v_catalogo_publico")
    .select("id_producto,nombre,descripcion,categoria,imagen_principal,destacado,orden_catalogo")
    .eq("id_producto", id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapCatalogRow(data) : null;
}

export async function fetchProductGallery(id: string): Promise<string[]> {
  if (!supabaseConfigured || !supabase) {
    return catalogFallback().find((product) => product.id === id)?.images ?? [];
  }

  const { data, error } = await supabase
    .from("v_producto_imagenes_publico")
    .select("url,orden,es_principal")
    .eq("id_producto", id)
    .order("es_principal", { ascending: false })
    .order("orden", { ascending: true });

  if (error) throw error;
  return (data ?? [])
    .map((row: { url?: string }) => row.url)
    .filter((url): url is string => Boolean(url));
}

function mapCatalogRow(row: Record<string, unknown>): PublicCatalogProduct {
  const id = String(row.id_producto ?? "");
  const image = typeof row.imagen_principal === "string" ? row.imagen_principal : "";
  return {
    id,
    name: String(row.nombre ?? ""),
    category: String(row.categoria ?? "") as Product["category"],
    images: image ? [image] : [],
    description: String(row.descripcion ?? ""),
    featured: Boolean(row.destacado),
    order: typeof row.orden_catalogo === "number" ? row.orden_catalogo : 0,
  };
}
