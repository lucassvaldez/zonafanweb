import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { DEMO_PRODUCTOS, DEMO_STOCK_BASE } from "@/lib/demo-data";
import { REAL_SIZE_ORDER } from "@/lib/stock";
import type { ProductoRow, StockBaseRow } from "@/types/database";

export interface CatalogData {
  productos: ProductoRow[];
  stockBase: StockBaseRow[];
  isDemoMode: boolean;
  errorMessage: string | null;
}

export function sortStockRows(rows: StockBaseRow[]): StockBaseRow[] {
  return [...rows].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === "remera" ? -1 : 1;
    if (a.color !== b.color) return a.color === "negro" ? -1 : 1;
    return REAL_SIZE_ORDER[a.talle_real] - REAL_SIZE_ORDER[b.talle_real];
  });
}

export async function getPublicCatalogData(): Promise<CatalogData> {
  if (!isSupabaseConfigured()) {
    return {
      productos: DEMO_PRODUCTOS,
      stockBase: DEMO_STOCK_BASE,
      isDemoMode: true,
      errorMessage: null,
    };
  }

  const supabase = await createClient();

  const [productosRes, stockRes] = await Promise.all([
    supabase
      .from("productos")
      .select("id, nombre, club, tipo, color, imagen_url, imagenes_urls, precio, descripcion, activo, created_at, updated_at")
      .eq("activo", true)
      .order("created_at", { ascending: false }),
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
    productos: (productosRes.data ?? []) as ProductoRow[],
    stockBase: sortStockRows((stockRes.data ?? []) as StockBaseRow[]),
    isDemoMode: false,
    errorMessage: null,
  };
}

export async function getProductById(id: string): Promise<{
  producto: ProductoRow | null;
  related: ProductoRow[];
  stockBase: StockBaseRow[];
  isDemoMode: boolean;
}> {
  if (!isSupabaseConfigured()) {
    const producto = DEMO_PRODUCTOS.find((p) => p.id === id && p.activo) ?? null;
    const related = DEMO_PRODUCTOS.filter(
      (p) => p.id !== id && p.activo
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

  const supabase = await createClient();

  const [productoRes, stockRes] = await Promise.all([
    supabase
      .from("productos")
      .select("id, nombre, club, tipo, color, imagen_url, imagenes_urls, precio, descripcion, activo, created_at, updated_at")
      .eq("id", id)
      .eq("activo", true)
      .maybeSingle(),
    supabase
      .from("stock_base")
      .select("id, tipo, color, talle_real, disponible, updated_at"),
  ]);

  const producto = (productoRes.data as ProductoRow | null) ?? null;
  if (!producto) {
    return {
      producto: null,
      related: [],
      stockBase: sortStockRows((stockRes.data ?? []) as StockBaseRow[]),
      isDemoMode: false,
    };
  }

  const { data: relatedData } = await supabase
    .from("productos")
    .select("id, nombre, club, tipo, color, imagen_url, imagenes_urls, precio, descripcion, activo, created_at, updated_at")
    .eq("activo", true)
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(12);

  const allOthers = (relatedData ?? []) as ProductoRow[];
  const related = allOthers
    .sort((a, b) => {
      const aScore = (a.club === producto.club ? 2 : 0) + (a.tipo === producto.tipo ? 1 : 0);
      const bScore = (b.club === producto.club ? 2 : 0) + (b.tipo === producto.tipo ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  return {
    producto,
    related,
    stockBase: sortStockRows((stockRes.data ?? []) as StockBaseRow[]),
    isDemoMode: false,
  };
}
