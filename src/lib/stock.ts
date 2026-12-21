import type {
  Club,
  CustomProductSize,
  GarmentColor,
  GarmentType,
  ProductColorImages,
  ProductColorOption,
  ProductoRow,
  RealSize,
  StockBaseRow,
  VisibleSize,
} from "../types/database";

export const CLUB_OPTIONS: readonly Club[] = ["river", "boca", "argentina"] as const;

export const CLUB_LABELS: Record<Club, string> = {
  river: "River Plate",
  boca: "Boca Juniors",
  argentina: "Argentina",
};

export const CLUB_SHORT_LABELS: Record<Club, string> = {
  river: "River",
  boca: "Boca",
  argentina: "Argentina",
};

export const CLUB_CREST_SRC: Record<Club, string> = {
  river: "/brand/img/river.svg",
  boca: "/brand/img/boca.svg",
  argentina: "/brand/img/argentina.svg",
};

export const TIPO_LABELS: Record<GarmentType, string> = {
  remera: "Remera oversize",
  musculosa: "Musculosa",
};

export const COLOR_LABELS: Record<GarmentColor, string> = {
  negro: "Negro",
  blanco: "Blanco",
  otro: "Otro color",
};

export const PRODUCT_COLOR_OPTION_LABELS: Record<ProductColorOption, string> = {
  ambos: "Negro y Blanco",
  negro: "Solo Negro",
  blanco: "Solo Blanco",
  otro: "Otro color",
};

export const COLOR_ORDER: Record<GarmentColor, number> = {
  negro: 1,
  blanco: 2,
  otro: 3,
};

export function getColorDisplayLabel(
  color: GarmentColor,
  customColor?: string | null
): string {
  if (color === "otro") {
    const clean = customColor?.trim();
    return clean && clean.length > 0 ? clean : COLOR_LABELS.otro;
  }
  return COLOR_LABELS[color];
}

export const STANDARD_SIZES: readonly VisibleSize[] = [
  "S",
  "M",
  "L",
  "XL",
  "2XL",
] as const;

export const CUSTOM_SIZE_PRESETS: readonly string[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "2XL",
  "3XL",
] as const;

function parsePositiveNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.trim().replace(",", ".");
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function normalizeCustomSizes(raw: unknown): CustomProductSize[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CustomProductSize[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const talle = String(record.talle ?? "").trim().toUpperCase();
    if (!talle || seen.has(talle)) continue;
    seen.add(talle);
    result.push({
      talle,
      ancho: parsePositiveNumber(record.ancho),
      alto: parsePositiveNumber(record.alto),
    });
  }

  return result;
}

export function getProductTypeLabel(
  producto: Pick<ProductoRow, "tipo" | "es_camiseta_jugador">
): string {
  return producto.es_camiseta_jugador
    ? "Camiseta versión jugador"
    : TIPO_LABELS[producto.tipo];
}

export const REMERA_SIZES: readonly VisibleSize[] = STANDARD_SIZES;

export interface SizeMeasurements {
  ancho: number;
  alto: number;
}

/**
 * Medidas en centímetros (prenda apoyada en superficie plana):
 * - ancho: de axila a axila
 * - alto: del cuello a la base inferior
 */
export const SIZE_CHART: Record<VisibleSize, SizeMeasurements> = {
  S: { ancho: 53, alto: 70 },
  M: { ancho: 55, alto: 73 },
  L: { ancho: 59, alto: 75 },
  XL: { ancho: 60, alto: 78 },
  "2XL": { ancho: 64, alto: 81 },
};

export const SIZE_CHART_ROWS = STANDARD_SIZES.map((talle) => ({
  talle,
  ...SIZE_CHART[talle],
}));

export const REAL_SIZE_ORDER: Record<RealSize, number> = {
  S: 1,
  M: 2,
  L: 3,
  XL: 4,
  "2XL": 5,
};

export function getVisibleSizesForType(_tipo: GarmentType): readonly VisibleSize[] {
  void _tipo;
  return STANDARD_SIZES;
}

export function getRealSizesForType(_tipo: GarmentType): readonly RealSize[] {
  void _tipo;
  return STANDARD_SIZES;
}

/**
 * Mapea el talle visible al talle base real del proveedor (1:1 de S a 2XL).
 */
export function mapVisibleSizeToRealSize(
  _tipo: GarmentType,
  visibleSize: VisibleSize
): RealSize {
  void _tipo;
  return visibleSize;
}

export function getAvailableColorsForProduct(
  productColor: ProductColorOption,
  imagenesPorColor?: ProductColorImages | null
): readonly GarmentColor[] {
  const hasNegro = normalizeUrlList(imagenesPorColor?.negro).length > 0;
  const hasBlanco = normalizeUrlList(imagenesPorColor?.blanco).length > 0;
  const hasOtro = normalizeUrlList(imagenesPorColor?.otro).length > 0;

  // Si el producto tiene fotos cargadas por color, la disponibilidad de cada color
  // depende directamente de si tiene fotos subidas.
  if (hasNegro || hasBlanco || hasOtro) {
    const colors: GarmentColor[] = [];
    if (hasNegro) colors.push("negro");
    if (hasBlanco) colors.push("blanco");
    if (hasOtro) colors.push("otro");
    return colors;
  }

  // Fallback para productos cargados antes de tener fotos por color
  if (productColor === "ambos") {
    return ["negro", "blanco"];
  }
  return [productColor];
}

export function findStockRow(
  stockRows: readonly StockBaseRow[],
  tipo: GarmentType,
  color: GarmentColor,
  talleReal: RealSize
): StockBaseRow | undefined {
  return stockRows.find(
    (row) => row.tipo === tipo && row.color === color && row.talle_real === talleReal
  );
}

export function isVariantInStock(
  stockRows: readonly StockBaseRow[],
  tipo: GarmentType,
  color: GarmentColor,
  visibleSize: VisibleSize
): boolean {
  const realSize = mapVisibleSizeToRealSize(tipo, visibleSize);
  const row = findStockRow(stockRows, tipo, color, realSize);
  return Boolean(row?.disponible);
}

export function hasAnyStockForColor(
  stockRows: readonly StockBaseRow[],
  tipo: GarmentType,
  color: GarmentColor
): boolean {
  return getVisibleSizesForType(tipo).some((size) =>
    isVariantInStock(stockRows, tipo, color, size)
  );
}

export function hasAnyStockForProduct(
  stockRows: readonly StockBaseRow[],
  producto: Pick<
    ProductoRow,
    "tipo" | "color" | "imagenes_por_color" | "es_camiseta_jugador" | "talles_personalizados"
  >
): boolean {
  return getAvailableColorsForProduct(
    producto.color,
    producto.imagenes_por_color
  ).some((color) => hasAnyStockForProductColor(stockRows, producto, color));
}

export function getProductSizes(
  producto: Pick<
    ProductoRow,
    "tipo" | "es_camiseta_jugador" | "talles_personalizados"
  >
): readonly string[] {
  if (producto.es_camiseta_jugador) {
    return normalizeCustomSizes(producto.talles_personalizados).map(
      (s) => s.talle
    );
  }
  return getVisibleSizesForType(producto.tipo);
}

export function isProductVariantInStock(
  stockRows: readonly StockBaseRow[],
  producto: Pick<
    ProductoRow,
    "tipo" | "es_camiseta_jugador" | "talles_personalizados"
  >,
  color: GarmentColor,
  size: string
): boolean {
  if (producto.es_camiseta_jugador) {
    return normalizeCustomSizes(producto.talles_personalizados).some(
      (s) => s.talle === size
    );
  }
  return isVariantInStock(stockRows, producto.tipo, color, size as VisibleSize);
}

export function hasAnyStockForProductColor(
  stockRows: readonly StockBaseRow[],
  producto: Pick<
    ProductoRow,
    "tipo" | "es_camiseta_jugador" | "talles_personalizados"
  >,
  color: GarmentColor
): boolean {
  if (producto.es_camiseta_jugador) {
    return normalizeCustomSizes(producto.talles_personalizados).length > 0;
  }
  return hasAnyStockForColor(stockRows, producto.tipo, color);
}

export function getProductSizeMeasurements(
  producto: Pick<ProductoRow, "es_camiseta_jugador" | "talles_personalizados">,
  size: string
): { ancho: number | null; alto: number | null } | null {
  if (producto.es_camiseta_jugador) {
    const match = normalizeCustomSizes(producto.talles_personalizados).find(
      (s) => s.talle === size
    );
    if (!match || (match.ancho === null && match.alto === null)) {
      return null;
    }
    return { ancho: match.ancho, alto: match.alto };
  }
  const chart = SIZE_CHART[size as VisibleSize];
  return chart ? { ancho: chart.ancho, alto: chart.alto } : null;
}

export function formatMeasurementsSummary(
  measurements: { ancho: number | null; alto: number | null } | null
): string | null {
  if (!measurements) return null;
  if (measurements.ancho !== null && measurements.alto !== null) {
    return `${measurements.ancho} × ${measurements.alto} cm`;
  }
  if (measurements.ancho !== null) {
    return `Ancho ${measurements.ancho} cm`;
  }
  if (measurements.alto !== null) {
    return `Alto ${measurements.alto} cm`;
  }
  return null;
}

function normalizeUrlList(urls?: readonly string[] | null): string[] {
  if (!Array.isArray(urls)) return [];
  return Array.from(new Set(urls.map((url) => url.trim()).filter(Boolean)));
}

export function getProductImages(
  producto: Pick<ProductoRow, "imagen_url" | "imagenes_urls" | "imagenes_por_color">
): string[] {
  const fromGallery = normalizeUrlList(producto.imagenes_urls);
  const main = producto.imagen_url?.trim() ?? "";

  if (fromGallery.length > 0) {
    if (main && !fromGallery.includes(main)) {
      return [main, ...fromGallery];
    }
    return fromGallery;
  }

  const fromByColor = normalizeUrlList([
    ...(producto.imagenes_por_color?.negro ?? []),
    ...(producto.imagenes_por_color?.blanco ?? []),
    ...(producto.imagenes_por_color?.otro ?? []),
  ]);
  if (fromByColor.length > 0) {
    return fromByColor;
  }

  return main ? [main] : [];
}

/**
 * Devuelve las fotos del producto filtradas por el color elegido (negro / blanco).
 * Si ese color aún no tiene fotos propias cargadas, cae a las fotos generales del modelo.
 */
export function getProductImagesForColor(
  producto: Pick<ProductoRow, "imagen_url" | "imagenes_urls" | "imagenes_por_color">,
  color?: GarmentColor
): string[] {
  if (color) {
    const colorUrls = normalizeUrlList(producto.imagenes_por_color?.[color]);
    if (colorUrls.length > 0) {
      return colorUrls;
    }
  }
  return getProductImages(producto);
}

export interface ProductPricing {
  originalPrice: number | null;
  effectivePrice: number | null;
  discountPrice: number | null;
  discountPercent: number | null;
  hasDiscount: boolean;
}

export function getProductPricing(
  producto: Pick<ProductoRow, "precio" | "precio_descuento">
): ProductPricing {
  const original = producto.precio;
  const discount = producto.precio_descuento;

  if (
    typeof original === "number" &&
    Number.isFinite(original) &&
    original > 0 &&
    typeof discount === "number" &&
    Number.isFinite(discount) &&
    discount >= 0 &&
    discount < original
  ) {
    const rawPercent = Math.round(((original - discount) / original) * 100);
    const discountPercent = Math.max(1, Math.min(99, rawPercent));
    return {
      originalPrice: original,
      effectivePrice: discount,
      discountPrice: discount,
      discountPercent,
      hasDiscount: true,
    };
  }

  return {
    originalPrice:
      typeof original === "number" && Number.isFinite(original) ? original : null,
    effectivePrice:
      typeof original === "number" && Number.isFinite(original) ? original : null,
    discountPrice: null,
    discountPercent: null,
    hasDiscount: false,
  };
}

export function formatPriceARS(precio: number | null | undefined): string | null {
  if (precio === null || precio === undefined || Number.isNaN(precio)) {
    return null;
  }
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

export function sortProductsAlphabetically<
  T extends Pick<ProductoRow, "nombre">,
>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" })
  );
}
