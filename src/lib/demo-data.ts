import type { ProductoRow, StockBaseRow } from "../types/database";

/**
 * Datos de demostración utilizados únicamente cuando todavía no se
 * configuraron las variables de entorno de Supabase (.env.local).
 */
export const DEMO_STOCK_BASE: StockBaseRow[] = [
  // Remeras oversize negras
  { id: "demo-rem-neg-s", tipo: "remera", color: "negro", talle_real: "S", disponible: true },
  { id: "demo-rem-neg-m", tipo: "remera", color: "negro", talle_real: "M", disponible: true },
  { id: "demo-rem-neg-l", tipo: "remera", color: "negro", talle_real: "L", disponible: true },
  { id: "demo-rem-neg-xl", tipo: "remera", color: "negro", talle_real: "XL", disponible: true },
  { id: "demo-rem-neg-2xl", tipo: "remera", color: "negro", talle_real: "2XL", disponible: false },
  // Remeras oversize blancas
  { id: "demo-rem-bla-s", tipo: "remera", color: "blanco", talle_real: "S", disponible: true },
  { id: "demo-rem-bla-m", tipo: "remera", color: "blanco", talle_real: "M", disponible: true },
  { id: "demo-rem-bla-l", tipo: "remera", color: "blanco", talle_real: "L", disponible: true },
  { id: "demo-rem-bla-xl", tipo: "remera", color: "blanco", talle_real: "XL", disponible: false },
  { id: "demo-rem-bla-2xl", tipo: "remera", color: "blanco", talle_real: "2XL", disponible: true },
  // Remeras / Camisetas otro color
  { id: "demo-rem-otr-s", tipo: "remera", color: "otro", talle_real: "S", disponible: true },
  { id: "demo-rem-otr-m", tipo: "remera", color: "otro", talle_real: "M", disponible: true },
  { id: "demo-rem-otr-l", tipo: "remera", color: "otro", talle_real: "L", disponible: true },
  { id: "demo-rem-otr-xl", tipo: "remera", color: "otro", talle_real: "XL", disponible: true },
  { id: "demo-rem-otr-2xl", tipo: "remera", color: "otro", talle_real: "2XL", disponible: true },
  // Musculosas negras
  { id: "demo-mus-neg-s", tipo: "musculosa", color: "negro", talle_real: "S", disponible: true },
  { id: "demo-mus-neg-m", tipo: "musculosa", color: "negro", talle_real: "M", disponible: true },
  { id: "demo-mus-neg-l", tipo: "musculosa", color: "negro", talle_real: "L", disponible: true },
  { id: "demo-mus-neg-xl", tipo: "musculosa", color: "negro", talle_real: "XL", disponible: true },
  { id: "demo-mus-neg-2xl", tipo: "musculosa", color: "negro", talle_real: "2XL", disponible: true },
  // Musculosas blancas
  { id: "demo-mus-bla-s", tipo: "musculosa", color: "blanco", talle_real: "S", disponible: true },
  { id: "demo-mus-bla-m", tipo: "musculosa", color: "blanco", talle_real: "M", disponible: true },
  { id: "demo-mus-bla-l", tipo: "musculosa", color: "blanco", talle_real: "L", disponible: true },
  { id: "demo-mus-bla-xl", tipo: "musculosa", color: "blanco", talle_real: "XL", disponible: true },
  { id: "demo-mus-bla-2xl", tipo: "musculosa", color: "blanco", talle_real: "2XL", disponible: false },
  // Musculosas otro color
  { id: "demo-mus-otr-s", tipo: "musculosa", color: "otro", talle_real: "S", disponible: true },
  { id: "demo-mus-otr-m", tipo: "musculosa", color: "otro", talle_real: "M", disponible: true },
  { id: "demo-mus-otr-l", tipo: "musculosa", color: "otro", talle_real: "L", disponible: true },
  { id: "demo-mus-otr-xl", tipo: "musculosa", color: "otro", talle_real: "XL", disponible: true },
  { id: "demo-mus-otr-2xl", tipo: "musculosa", color: "otro", talle_real: "2XL", disponible: true },
];

export const DEMO_PRODUCTOS: ProductoRow[] = [
  {
    id: "demo-river-banda-oversize",
    nombre: "Remera Oversize Banda 1901",
    slug: "remera-oversize-banda-1901-bn",
    club: "river",
    tipo: "remera",
    color: "ambos",
    imagen_url: "/demo/river-remera-negra.svg",
    imagenes_urls: ["/demo/river-remera-negra.svg", "/demo/river-musculosa-blanca.svg"],
    imagenes_por_color: {
      negro: ["/demo/river-remera-negra.svg"],
      blanco: ["/demo/river-musculosa-blanca.svg"],
    },
    precio: null,
    descripcion:
      "Algodón pesado 24/1 de calce amplio con hombros caídos. Estampa minimalista inspirada en la banda histórica de River Plate, estampada a pedido.",
    activo: true,
  },
  {
    id: "demo-river-nunez-musculosa",
    nombre: "Musculosa Núñez Street",
    slug: "musculosa-nunez-street-bn",
    club: "river",
    tipo: "musculosa",
    color: "ambos",
    imagen_url: "/demo/river-musculosa-blanca.svg",
    precio: null,
    descripcion:
      "Musculosa urbana de algodón suave con sisa amplia. Disponible en negro y blanco, del S al 2XL.",
    activo: true,
  },
  {
    id: "demo-boca-ribera-oversize",
    nombre: "Remera Oversize La Ribera 1905",
    slug: "remera-oversize-la-ribera-1905-bn",
    club: "boca",
    tipo: "remera",
    color: "ambos",
    imagen_url: "/demo/boca-remera-negra.svg",
    imagenes_urls: ["/demo/boca-remera-negra.svg", "/demo/boca-musculosa-negra.svg"],
    imagenes_por_color: {
      negro: ["/demo/boca-remera-negra.svg", "/demo/boca-musculosa-negra.svg"],
      blanco: ["/demo/argentina-remera-blanca.svg"],
    },
    precio: null,
    descripcion:
      "Corte boxy oversize con cuello rib grueso y estampa en alta definición homenaje a Boca Juniors. Producción por pedido.",
    activo: true,
  },
  {
    id: "demo-boca-xeneize-musculosa",
    nombre: "Musculosa Xeneize Gold",
    slug: "musculosa-xeneize-gold-n",
    club: "boca",
    tipo: "musculosa",
    color: "negro",
    imagen_url: "/demo/boca-musculosa-negra.svg",
    precio: null,
    descripcion:
      "Diseño urbano minimalista en negro con detalles dorados. Disponible del S al 2XL.",
    activo: true,
  },
  {
    id: "demo-arg-albiceleste-oversize",
    nombre: "Remera Oversize Albiceleste III",
    slug: "remera-oversize-albiceleste-iii-bn",
    club: "argentina",
    tipo: "remera",
    color: "ambos",
    imagen_url: "/demo/argentina-remera-blanca.svg",
    precio: null,
    descripcion:
      "Remera oversize edición tres estrellas en algodón peinado de alto gramaje. Ideal para uso diario y partido.",
    activo: true,
  },
  {
    id: "demo-arg-tres-estrellas-musculosa",
    nombre: "Musculosa Tres Estrellas",
    slug: "musculosa-tres-estrellas-b",
    club: "argentina",
    tipo: "musculosa",
    color: "blanco",
    imagen_url: "/demo/argentina-musculosa-blanca.svg",
    precio: null,
    descripcion:
      "Musculosa fresca de corte urbano con gráfica celeste y negra. Disponible del S al 2XL.",
    activo: true,
  },
];
