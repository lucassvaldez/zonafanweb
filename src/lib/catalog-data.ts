import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import { DEMO_PRODUCTOS, DEMO_STOCK_BASE } from "@/lib/demo-data";
import {
  COLOR_ORDER,
  REAL_SIZE_ORDER,
  sortProductsAlphabetically,
} from "@/lib/stock";
import { isUuid } from "@/lib/slug";
import type { ProductoRow, StockBaseRow } from "@/types/database";

export interface CatalogData {
  productos: ProductoRow[];
  stockBase: StockBaseRow[];
  isDemoMode: boolean;
  errorMessage: string | null;
}

const PRODUCT_SELECT_FIELDS =
  "id, nombre, slug, club, tipo, color, color_personalizado, es_camiseta_jugador, talles_personalizados, imagen_url, imagenes_urls, imagenes_por_color, precio, precio_descuento, descripcion, activo, created_at, updated_at";

export function sortStockRows(rows: StockBaseRow[]): StockBaseRow[] {
  return [...rows].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === "remera" ? -1 : 1;
    if (a.color !== b.color) return COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
    return REAL_SIZE_ORDER[a.talle_real] - REAL_SIZE_ORDER[b.talle_real];
  });
}

export async function getPublicCatalogData(): Promise<CatalogData> {
  if (!isSupabaseConfigured()) {
    return {
      productos: sortProductsAlphabetically(DEMO_PRODUCTOS),
      stockBase: DEMO_STOCK_BASE,
      isDemoMode: true,
      errorMessage: null,
    };
  }

  const supabase = createPublicClient();

  const [productosRes, stockRes] = await Promise.all([
    supabase
      .from("productos")
      .select(PRODUCT_SELECT_FIELDS)
      .eq("activo", true)
      .order("nombre", { ascending: true }),
    supabase
      .from("stock_base")
      .select("id, tipo, color, talle_real, disponible, updated_at"),
  ]);

  if (productosRes.error || stockRes.error) {
    return {
      productos: [],
      stockBase: [],
      isDemoMode: false,
      errorMessage:
        productosRes.error?.message ||
        stockRes.error?.message ||
        "No se pudo conectar con Supabase.",
    };
  }

  return {
    productos: sortProductsAlphabetically((productosRes.data ?? []) as ProductoRow[]),
    stockBase: sortStockRows((stockRes.data ?? []) as StockBaseRow[]),
    isDemoMode: false,
    errorMessage: null,
  };
}

/**
 * Envuelto con `React.cache` para deduplicar las consultas a Supabase cuando
 * `generateMetadata()` y `ProductPage()` piden el mismo `slug`/`id` en un
 * mismo render. Las 3 queries corren en paralelo dentro de un único `Promise.all`.
 */
export const getProductBySlugOrId = cache(async (slugOrId: string): Promise<{
  producto: ProductoRow | null;
  related: ProductoRow[];
  stockBase: StockBaseRow[];
  isDemoMode: boolean;
}> => {
  let clean = slugOrId.trim();
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Keep raw value if malformed URI sequence
  }
  const normalizedSlug = clean.toLowerCase();

  if (!isSupabaseConfigured()) {
    const producto =
      DEMO_PRODUCTOS.find(
        (p) =>
          p.activo &&
          (p.id === clean || (p.slug?.toLowerCase() ?? "") === normalizedSlug)
      ) ?? null;
    const related = DEMO_PRODUCTOS.filter(
      (p) => p.activo && (!producto || p.id !== producto.id)
    )
      .sort((a, b) => {
        if (!producto) return 0;
        const aSame = a.club === producto.club ? 1 : 0;
        const bSame = b.club === producto.club ? 1 : 0;
        return bSame - aSame;
      })
      .slice(0, 4);

    return {
      producto,
      related,
      stockBase: DEMO_STOCK_BASE,
      isDemoMode: true,
    };
  }

  const supabase = createPublicClient();
  const lookupColumn = isUuid(clean) ? "id" : "slug";
  const lookupValue = lookupColumn === "id" ? clean : normalizedSlug;

  const [productoRes, stockRes, relatedRes] = await Promise.all([
    supabase
      .from("productos")
      .select(PRODUCT_SELECT_FIELDS)
      .eq(lookupColumn, lookupValue)
      .eq("activo", true)
      .maybeSingle(),
    supabase
      .from("stock_base")
      .select("id, tipo, color, talle_real, disponible, updated_at"),
    supabase
      .from("productos")
      .select(PRODUCT_SELECT_FIELDS)
      .eq("activo", true)
      .order("created_at", { ascending: false })
      .limit(13),
  ]);

  let producto = (productoRes.data as ProductoRow | null) ?? null;
  const stockBase = sortStockRows((stockRes.data ?? []) as StockBaseRow[]);

  // Fallback retrocompatible para slugs viejos sin tipo/color (ej. /productos/capitan-otamendi)
  if (
    !producto &&
    lookupColumn === "slug" &&
    /^[a-z0-9-]+$/.test(normalizedSlug)
  ) {
    const { data: legacyMatch } = await supabase
      .from("productos")
      .select(PRODUCT_SELECT_FIELDS)
      .eq("activo", true)
      .or(
        `slug.like.remera-${normalizedSlug}-%,slug.like.camiseta-${normalizedSlug}-%,slug.like.musculosa-${normalizedSlug}-%`
      )
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    producto = (legacyMatch as ProductoRow | null) ?? null;
  }

  if (!producto) {
    return {
      producto: null,
      related: [],
      stockBase,
      isDemoMode: false,
    };
  }

  const allOthers = ((relatedRes.data ?? []) as ProductoRow[]).filter(
    (p) => p.id !== producto.id
  );
  const related = allOthers
    .sort((a, b) => {
      const aScore =
        (a.club === producto.club ? 2 : 0) + (a.tipo === producto.tipo ? 1 : 0);
      const bScore =
        (b.club === producto.club ? 2 : 0) + (b.tipo === producto.tipo ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  return {
    producto,
    related,
    stockBase,
    isDemoMode: false,
  };
});

export const getProductById = getProductBySlugOrId;
