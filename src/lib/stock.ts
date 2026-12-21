import type {
  Club,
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
  producto: Pick<ProductoRow, "tipo" | "color" | "imagenes_por_color">
): boolean {
  return getAvailableColorsForProduct(
    producto.color,
    producto.imagenes_por_color
  ).some((color) => hasAnyStockForColor(stockRows, producto.tipo, color));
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
