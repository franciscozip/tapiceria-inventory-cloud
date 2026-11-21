export type ProductCategory = "Sillones" | "Sofás" | "Butacas" | "Sillas";

export type ProductDetails = {
  materials?: string;
  finishes?: string;
  colors?: string;
  dimensions?: string;
  variants?: string;
};

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  images: string[];
  description: string;
  featured: boolean;
  order: number;
  details?: ProductDetails;
};

export const products: Product[] = [
  {
    id: "sofa-nomada",
    name: "Sofá Nómada — referencia",
    category: "Sofás",
    images: [
      "https://images.unsplash.com/photo-1512212621149-107ffe572d2f?auto=format&fit=crop&w=1600&q=88",
      "https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1600&q=88",
      "https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Una referencia visual de líneas serenas y presencia cálida, pensada para imaginar un espacio de descanso con carácter.",
    featured: true,
    order: 1,
  },
  {
    id: "butaca-terracota",
    name: "Butaca Terracota — referencia",
    category: "Butacas",
    images: [
      "https://images.unsplash.com/photo-1601366533287-5ee4c763ae4e?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Referencia provisional de una butaca envolvente, de proporciones cómodas y una expresión sobria.",
    featured: true,
    order: 2,
  },
  {
    id: "sillon-lino",
    name: "Sillón Lino — referencia",
    category: "Sillones",
    images: [
      "https://images.unsplash.com/photo-1601392740426-907c7b028119?auto=format&fit=crop&w=1600&q=88",
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Una referencia visual de espíritu ligero y textura amable para proyectos de renovación o mobiliario nuevo.",
    featured: true,
    order: 3,
  },
  {
    id: "sofa-umbral",
    name: "Sofá Umbral — referencia",
    category: "Sofás",
    images: [
      "https://images.unsplash.com/photo-1634497885778-152eb6fd543d?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Referencia provisional de un sofá de perfil limpio y lenguaje contemporáneo para ambientes tranquilos.",
    featured: false,
    order: 4,
  },
  {
    id: "silla-taller",
    name: "Silla Taller — referencia",
    category: "Sillas",
    images: [
      "https://images.unsplash.com/photo-1722357533644-9b20e356ba5f?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Referencia provisional de una silla esencial, pensada para destacar la honestidad de sus formas.",
    featured: false,
    order: 5,
  },
  {
    id: "sofa-arcilla",
    name: "Sofá Arcilla — referencia",
    category: "Sofás",
    images: [
      "https://images.unsplash.com/photo-1517858818796-d31fc694c92a?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Una referencia visual de volumen generoso y tonalidad terrosa para inspirar un espacio acogedor.",
    featured: false,
    order: 6,
  },
  {
    id: "sillon-oliva",
    name: "Sillón Oliva — referencia",
    category: "Sillones",
    images: [
      "https://images.unsplash.com/photo-1647943499244-032308c2088a?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Referencia provisional de un sillón de descanso con una silueta amable y un acento de color natural.",
    featured: false,
    order: 7,
  },
  {
    id: "silla-serena",
    name: "Silla Serena — referencia",
    category: "Sillas",
    images: [
      "https://images.unsplash.com/photo-1683342952214-7a16488a2876?auto=format&fit=crop&w=1600&q=88",
    ],
    description:
      "Referencia provisional de una silla de líneas suaves, adecuada para imaginar distintas opciones de tapizado.",
    featured: false,
    order: 8,
  },
];

export const categories = ["Todos", "Sillones", "Sofás", "Butacas", "Sillas"] as const;
export type CategoryFilter = (typeof categories)[number];
