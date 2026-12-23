import type { ProductoRow } from "../types/database";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function slugifyProductName(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleaned || "producto";
}

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function getProductPath(
  producto: Pick<ProductoRow, "id" | "slug">
): string {
  const segment = producto.slug?.trim() || producto.id;
  return `/productos/${encodeURIComponent(segment)}`;
}

export interface BuildProductSlugInput {
  nombre: string;
  tipo: "remera" | "musculosa";
  esCamisetaJugador?: boolean;
  hasNegro?: boolean;
  hasBlanco?: boolean;
  hasOtro?: boolean;
  colorPersonalizado?: string | null;
}

export function buildProductSlug(input: BuildProductSlugInput): string {
  const typePrefix =
    input.tipo === "musculosa"
      ? "musculosa"
      : input.esCamisetaJugador
        ? "camiseta"
        : "remera";

  const nameSlug = slugifyProductName(input.nombre);
  const baseWithType =
    nameSlug === typePrefix || nameSlug.startsWith(`${typePrefix}-`)
      ? nameSlug
      : `${typePrefix}-${nameSlug}`;

  let colorSuffix = "";
  if (input.hasBlanco && input.hasNegro) {
    colorSuffix = "bn";
  } else if (input.hasBlanco) {
    colorSuffix = "b";
  } else if (input.hasNegro) {
    colorSuffix = "n";
  } else if (input.hasOtro && input.colorPersonalizado?.trim()) {
    colorSuffix = slugifyProductName(input.colorPersonalizado);
  }

  if (
    colorSuffix &&
    baseWithType !== colorSuffix &&
    !baseWithType.endsWith(`-${colorSuffix}`)
  ) {
    return `${baseWithType}-${colorSuffix}`;
  }

  return baseWithType;
}

export function buildUniqueSlug(
  baseName: string,
  existingSlugs: Iterable<string>
): string {
  const base = slugifyProductName(baseName);
  const taken = new Set<string>();
  for (const slug of existingSlugs) {
    const normalized = slug.trim().toLowerCase();
    if (normalized) taken.add(normalized);
  }

  if (!taken.has(base)) {
    return base;
  }

  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand below
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
