"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Plus,
  Upload,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowLeft,
  ArrowRight,
  Images,
  Link2,
  Check,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  buildProductSlug,
  buildUniqueSlug,
  copyTextToClipboard,
  getProductPath,
  slugifyProductName,
} from "@/lib/slug";
import {
  applyBrandWatermark,
  type WatermarkMode,
} from "@/lib/watermark";
import {
  CLUB_CREST_SRC,
  CLUB_LABELS,
  CLUB_SHORT_LABELS,
  CUSTOM_SIZE_PRESETS,
  PRODUCT_COLOR_OPTION_LABELS,
  formatPriceARS,
  getProductImages,
  getProductPricing,
  getProductTypeLabel,
  normalizeCustomSizes,
  sortProductsAlphabetically,
} from "@/lib/stock";
import type {
  Club,
  CustomProductSize,
  GarmentColor,
  GarmentType,
  ProductColorImages,
  ProductColorOption,
  ProductoRow,
} from "@/types/database";

interface ProductsManagerPanelProps {
  initialProducts: ProductoRow[];
  onProductsChange: (next: ProductoRow[]) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGES_PER_COLOR = 6;

type GalleryItem =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; id: string; file: File; previewUrl: string };

interface FormState {
  id: string | null;
  nombre: string;
  slug: string;
  club: Club;
  tipo: GarmentType;
  color: ProductColorOption;
  colorPersonalizado: string;
  esCamisetaJugador: boolean;
  precio: string;
  precioDescuento: string;
  descripcion: string;
  activo: boolean;
}

interface CustomSizeDraft {
  id: string;
  talle: string;
  ancho: string;
  alto: string;
}

const EMPTY_FORM: FormState = {
  id: null,
  nombre: "",
  slug: "",
  club: "river",
  tipo: "remera",
  color: "ambos",
  colorPersonalizado: "",
  esCamisetaJugador: false,
  precio: "",
  precioDescuento: "",
  descripcion: "",
  activo: true,
};

function revokeGalleryBlobs(items: readonly GalleryItem[]) {
  for (const item of items) {
    if (item.kind === "new") {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}

function toExistingItems(
  urls: readonly string[] | null | undefined,
  prefix: string
): GalleryItem[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url, idx) => ({
      kind: "existing" as const,
      id: `${prefix}-${idx}-${url.slice(-12)}`,
      url,
    }));
}

export function ProductsManagerPanel({
  initialProducts,
  onProductsChange,
}: ProductsManagerPanelProps) {
  const [products, setProducts] = useState<ProductoRow[]>(initialProducts);
  const [clubFilter, setClubFilter] = useState<"todos" | Club>("todos");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [negroGallery, setNegroGallery] = useState<GalleryItem[]>([]);
  const [blancoGallery, setBlancoGallery] = useState<GalleryItem[]>([]);
  const [otroGallery, setOtroGallery] = useState<GalleryItem[]>([]);
  const [customSizes, setCustomSizes] = useState<CustomSizeDraft[]>([]);
  const [applyWatermark, setApplyWatermark] = useState(true);
  const [watermarkMode, setWatermarkMode] = useState<WatermarkMode>("corner");
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const negroInputRef = useRef<HTMLInputElement | null>(null);
  const blancoInputRef = useRef<HTMLInputElement | null>(null);
  const otroInputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(1);

  const activeColorLabels: string[] = [];
  if (negroGallery.length > 0) activeColorLabels.push("Negro");
  if (blancoGallery.length > 0) activeColorLabels.push("Blanco");
  if (form.esCamisetaJugador && otroGallery.length > 0) {
    activeColorLabels.push(form.colorPersonalizado.trim() || "Otro color");
  }
  const activeColorsSummary =
    activeColorLabels.length === 0
      ? "Subí al menos una foto"
      : activeColorLabels.length === 1
        ? `Solo ${activeColorLabels[0]}`
        : activeColorLabels.join(" · ");

  const autoSlug = buildProductSlug({
    nombre: form.nombre || "producto",
    tipo: form.tipo,
    esCamisetaJugador: form.esCamisetaJugador,
    hasNegro: negroGallery.length > 0,
    hasBlanco: blancoGallery.length > 0,
    hasOtro: form.esCamisetaJugador && otroGallery.length > 0,
    colorPersonalizado: form.colorPersonalizado,
  });

  const clubCounts: Record<Club, number> = {
    river: products.filter((p) => p.club === "river").length,
    boca: products.filter((p) => p.club === "boca").length,
    argentina: products.filter((p) => p.club === "argentina").length,
  };

  const filteredProducts =
    clubFilter === "todos"
      ? products
      : products.filter((p) => p.club === clubFilter);

  function resetForm() {
    revokeGalleryBlobs(negroGallery);
    revokeGalleryBlobs(blancoGallery);
    revokeGalleryBlobs(otroGallery);
    setForm(EMPTY_FORM);
    setNegroGallery([]);
    setBlancoGallery([]);
    setOtroGallery([]);
    setCustomSizes([]);
    setSlugManuallyEdited(false);
    if (negroInputRef.current) negroInputRef.current.value = "";
    if (blancoInputRef.current) blancoInputRef.current.value = "";
    if (otroInputRef.current) otroInputRef.current.value = "";
  }

  function startEdit(producto: ProductoRow) {
    revokeGalleryBlobs(negroGallery);
    revokeGalleryBlobs(blancoGallery);
    revokeGalleryBlobs(otroGallery);

    const byColor = producto.imagenes_por_color ?? {};
    let nextNegro = toExistingItems(byColor.negro, `ex-n-${producto.id}`);
    let nextBlanco = toExistingItems(byColor.blanco, `ex-b-${producto.id}`);
    let nextOtro = toExistingItems(byColor.otro, `ex-o-${producto.id}`);

    // Compatibilidad con productos cargados antes de tener fotos por color
    if (nextNegro.length === 0 && nextBlanco.length === 0 && nextOtro.length === 0) {
      const legacy = getProductImages(producto);
      if (producto.color === "blanco") {
        nextBlanco = toExistingItems(legacy, `leg-b-${producto.id}`);
      } else if (producto.color === "otro") {
        nextOtro = toExistingItems(legacy, `leg-o-${producto.id}`);
      } else {
        nextNegro = toExistingItems(legacy, `leg-n-${producto.id}`);
      }
    }

    const isPlayerJersey = Boolean(
      producto.es_camiseta_jugador || nextOtro.length > 0
    );

    setForm({
      id: producto.id,
      nombre: producto.nombre,
      slug: producto.slug ?? slugifyProductName(producto.nombre),
      club: producto.club,
      tipo: producto.tipo,
      color: producto.color,
      colorPersonalizado: producto.color_personalizado ?? "",
      esCamisetaJugador: isPlayerJersey,
      precio: producto.precio !== null ? String(producto.precio) : "",
      precioDescuento:
        producto.precio_descuento !== null &&
        producto.precio_descuento !== undefined
          ? String(producto.precio_descuento)
          : "",
      descripcion: producto.descripcion ?? "",
      activo: producto.activo,
    });
    setSlugManuallyEdited(true);
    setNegroGallery(nextNegro);
    setBlancoGallery(nextBlanco);
    setOtroGallery(nextOtro);
    setCustomSizes(
      normalizeCustomSizes(producto.talles_personalizados).map((s) => ({
        id: `sz-${nextIdRef.current++}`,
        talle: s.talle,
        ancho: s.ancho !== null ? String(s.ancho) : "",
        alto: s.alto !== null ? String(s.alto) : "",
      }))
    );
    setFeedback(null);
    if (negroInputRef.current) negroInputRef.current.value = "";
    if (blancoInputRef.current) blancoInputRef.current.value = "";
    if (otroInputRef.current) otroInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFileChange(
    color: GarmentColor,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const current =
      color === "negro"
        ? negroGallery
        : color === "blanco"
          ? blancoGallery
          : otroGallery;
    const setter =
      color === "negro"
        ? setNegroGallery
        : color === "blanco"
          ? setBlancoGallery
          : setOtroGallery;

    setFeedback(null);
    const remainingSlots = MAX_IMAGES_PER_COLOR - current.length;
    if (remainingSlots <= 0) {
      setFeedback({
        type: "error",
        text: `Podés subir hasta ${MAX_IMAGES_PER_COLOR} fotos para el color ${color}.`,
      });
      event.target.value = "";
      return;
    }

    const incoming = Array.from(fileList);
    const added: GalleryItem[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (added.length >= remainingSlots) {
        errors.push(`Máximo de ${MAX_IMAGES_PER_COLOR} fotos en ${color}.`);
        break;
      }
      if (!file.type.startsWith("image/")) {
        errors.push(`"${file.name}" no es una imagen válida.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        errors.push(`"${file.name}" supera el máximo de 5 MB.`);
        continue;
      }
      added.push({
        kind: "new",
        id: `new-${color}-${nextIdRef.current++}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (added.length > 0) {
      setter((prev) => [...prev, ...added]);
    }
    if (errors.length > 0) {
      setFeedback({
        type: "error",
        text: errors.join(" "),
      });
    }

    event.target.value = "";
  }

  function removeGalleryItem(color: GarmentColor, id: string) {
    const setter =
      color === "negro"
        ? setNegroGallery
        : color === "blanco"
          ? setBlancoGallery
          : setOtroGallery;
    setter((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.kind === "new") {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function moveGalleryItem(
    color: GarmentColor,
    index: number,
    direction: -1 | 1
  ) {
    const setter =
      color === "negro"
        ? setNegroGallery
        : color === "blanco"
          ? setBlancoGallery
          : setOtroGallery;
    const nextIndex = index + direction;
    setter((prev) => {
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  }

  function addCustomSize(presetTalle = "") {
    const normalized = presetTalle.trim().toUpperCase();
    setCustomSizes((prev) => {
      if (
        normalized &&
        prev.some((row) => row.talle.trim().toUpperCase() === normalized)
      ) {
        return prev;
      }
      return [
        ...prev,
        {
          id: `sz-${nextIdRef.current++}`,
          talle: normalized,
          ancho: "",
          alto: "",
        },
      ];
    });
  }

  function updateCustomSize(
    id: string,
    field: "talle" | "ancho" | "alto",
    value: string
  ) {
    setCustomSizes((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function removeCustomSize(id: string) {
    setCustomSizes((prev) => prev.filter((row) => row.id !== id));
  }

  function togglePresetSize(presetTalle: string) {
    const normalized = presetTalle.trim().toUpperCase();
    if (!normalized) return;
    setCustomSizes((prev) => {
      const exists = prev.some(
        (row) => row.talle.trim().toUpperCase() === normalized
      );
      if (exists) {
        return prev.filter(
          (row) => row.talle.trim().toUpperCase() !== normalized
        );
      }
      return [
        ...prev,
        {
          id: `sz-${nextIdRef.current++}`,
          talle: normalized,
          ancho: "",
          alto: "",
        },
      ];
    });
  }

  async function uploadGallery(
    supabase: ReturnType<typeof createClient>,
    items: readonly GalleryItem[],
    color: GarmentColor
  ): Promise<{ urls: string[]; error: string | null }> {
    const urls: string[] = [];

    for (const item of items) {
      if (item.kind === "existing") {
        urls.push(item.url);
        continue;
      }

      const fileToUpload = applyWatermark
        ? await applyBrandWatermark(item.file, { mode: watermarkMode })
        : item.file;

      const ext =
        fileToUpload.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
        "jpg";
      const uniquePath = `${color}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("productos")
        .upload(uniquePath, fileToUpload, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        return {
          urls: [],
          error: `Error al subir "${item.file.name}" (${color}): ${uploadError.message}`,
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("productos").getPublicUrl(uniquePath);

      urls.push(publicUrl);
    }

    return { urls, error: null };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const cleanName = form.nombre.trim();
    if (!cleanName) {
      setFeedback({
        type: "error",
        text: "Ingresá un nombre para el modelo.",
      });
      return;
    }

    const effectiveOtroGallery = form.esCamisetaJugador ? otroGallery : [];

    if (
      negroGallery.length + blancoGallery.length + effectiveOtroGallery.length ===
      0
    ) {
      setFeedback({
        type: "error",
        text: form.esCamisetaJugador
          ? "Subí al menos una imagen (otro color, negro o blanco)."
          : "Subí al menos una imagen (negro o blanco).",
      });
      return;
    }

    const normalizedTalles: CustomProductSize[] = [];
    if (form.esCamisetaJugador) {
      if (customSizes.length === 0) {
        setFeedback({
          type: "error",
          text: "Agregá al menos un talle disponible para la camiseta versión jugador.",
        });
        return;
      }

      const seenTalles = new Set<string>();
      for (const row of customSizes) {
        const cleanTalle = row.talle.trim().toUpperCase();
        if (!cleanTalle) {
          setFeedback({
            type: "error",
            text: "Completá el nombre de todos los talles agregados o quitá los que estén vacíos.",
          });
          return;
        }
        if (seenTalles.has(cleanTalle)) {
          setFeedback({
            type: "error",
            text: `El talle "${cleanTalle}" está repetido.`,
          });
          return;
        }
        seenTalles.add(cleanTalle);

        const parseDim = (raw: string, label: string): number | null | "invalid" => {
          const trimmed = raw.trim().replace(",", ".");
          if (!trimmed) return null;
          const num = Number(trimmed);
          if (!Number.isFinite(num) || num <= 0) {
            setFeedback({
              type: "error",
              text: `El ${label} del talle ${cleanTalle} debe ser un número mayor a 0.`,
            });
            return "invalid";
          }
          return num;
        };

        const ancho = parseDim(row.ancho, "ancho");
        if (ancho === "invalid") return;
        const alto = parseDim(row.alto, "alto");
        if (alto === "invalid") return;

        normalizedTalles.push({ talle: cleanTalle, ancho, alto });
      }
    }

    const parsedPrecio = form.precio.trim()
      ? Number.parseInt(form.precio.trim(), 10)
      : null;
    if (parsedPrecio !== null && (Number.isNaN(parsedPrecio) || parsedPrecio < 0)) {
      setFeedback({
        type: "error",
        text: "El precio original debe ser un número entero mayor o igual a 0.",
      });
      return;
    }

    const parsedPrecioDescuento = form.precioDescuento.trim()
      ? Number.parseInt(form.precioDescuento.trim(), 10)
      : null;
    if (
      parsedPrecioDescuento !== null &&
      (Number.isNaN(parsedPrecioDescuento) || parsedPrecioDescuento < 0)
    ) {
      setFeedback({
        type: "error",
        text: "El precio con descuento debe ser un número entero mayor o igual a 0.",
      });
      return;
    }
    if (parsedPrecioDescuento !== null && parsedPrecio === null) {
      setFeedback({
        type: "error",
        text: "Para cargar un precio con descuento, ingresá primero el precio original.",
      });
      return;
    }
    if (
      parsedPrecioDescuento !== null &&
      parsedPrecio !== null &&
      parsedPrecioDescuento >= parsedPrecio
    ) {
      setFeedback({
        type: "error",
        text: "El precio con descuento debe ser menor al precio original.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const supabase = createClient();

      const negroRes = await uploadGallery(supabase, negroGallery, "negro");
      if (negroRes.error) {
        setFeedback({ type: "error", text: negroRes.error });
        return;
      }

      const blancoRes = await uploadGallery(supabase, blancoGallery, "blanco");
      if (blancoRes.error) {
        setFeedback({ type: "error", text: blancoRes.error });
        return;
      }

      const otroRes =
        effectiveOtroGallery.length > 0
          ? await uploadGallery(supabase, effectiveOtroGallery, "otro")
          : { urls: [], error: null };
      if (otroRes.error) {
        setFeedback({ type: "error", text: otroRes.error });
        return;
      }

      const byColorPayload: ProductColorImages = {};
      if (negroRes.urls.length > 0) byColorPayload.negro = negroRes.urls;
      if (blancoRes.urls.length > 0) byColorPayload.blanco = blancoRes.urls;
      if (otroRes.urls.length > 0) byColorPayload.otro = otroRes.urls;

      const uploadedColorsCount =
        (negroRes.urls.length > 0 ? 1 : 0) +
        (blancoRes.urls.length > 0 ? 1 : 0) +
        (otroRes.urls.length > 0 ? 1 : 0);

      const finalColor: ProductColorOption =
        uploadedColorsCount > 1
          ? "ambos"
          : negroRes.urls.length > 0
            ? "negro"
            : blancoRes.urls.length > 0
              ? "blanco"
              : "otro";

      const allUrls = Array.from(
        new Set([...negroRes.urls, ...blancoRes.urls, ...otroRes.urls])
      );

      const existingSlugs = products
        .filter((p) => p.id !== form.id)
        .map((p) => p.slug ?? "");
      const slugSource =
        slugManuallyEdited && form.slug.trim() ? form.slug.trim() : autoSlug;
      const finalSlug = buildUniqueSlug(slugSource, existingSlugs);

      const payload = {
        nombre: cleanName,
        slug: finalSlug,
        club: form.club,
        tipo: form.tipo,
        color: finalColor,
        color_personalizado:
          form.esCamisetaJugador && otroRes.urls.length > 0
            ? form.colorPersonalizado.trim() || null
            : null,
        es_camiseta_jugador: form.esCamisetaJugador,
        talles_personalizados: form.esCamisetaJugador ? normalizedTalles : [],
        imagen_url: allUrls[0],
        imagenes_urls: allUrls,
        imagenes_por_color: byColorPayload,
        precio: parsedPrecio,
        precio_descuento: parsedPrecioDescuento,
        descripcion: form.descripcion.trim() || null,
        activo: form.activo,
      };

      if (form.id) {
        const { data, error } = await supabase
          .from("productos")
          .update(payload)
          .eq("id", form.id)
          .select()
          .single();

        if (error) {
          setFeedback({
            type: "error",
            text:
              error.code === "23505"
                ? "Ya existe otro producto con ese enlace. Probá cambiando el texto del enlace."
                : `No se pudo guardar los cambios: ${error.message}`,
          });
          return;
        }

        const next = sortProductsAlphabetically(
          products.map((p) => (p.id === form.id ? (data as ProductoRow) : p))
        );
        setProducts(next);
        onProductsChange(next);
        resetForm();
        setFeedback({
          type: "success",
          text: `Producto "${cleanName}" actualizado correctamente.`,
        });
      } else {
        const { data, error } = await supabase
          .from("productos")
          .insert(payload)
          .select()
          .single();

        if (error) {
          setFeedback({
            type: "error",
            text:
              error.code === "23505"
                ? "Ya existe otro producto con ese enlace. Probá cambiando el texto del enlace."
                : `No se pudo crear el producto: ${error.message}`,
          });
          return;
        }

        const next = sortProductsAlphabetically([
          data as ProductoRow,
          ...products,
        ]);
        setProducts(next);
        onProductsChange(next);
        resetForm();
        setFeedback({
          type: "success",
          text: `Producto "${cleanName}" creado y publicado (${allUrls.length} ${
            allUrls.length === 1 ? "foto" : "fotos"
          }).`,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Error inesperado al guardar el producto.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(producto: ProductoRow) {
    if (busyId) return;
    setBusyId(producto.id);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("productos")
        .update({ activo: !producto.activo })
        .eq("id", producto.id)
        .select()
        .single();

      if (error) {
        setFeedback({
          type: "error",
          text: `No se pudo cambiar la visibilidad: ${error.message}`,
        });
        return;
      }

      const next = products.map((p) =>
        p.id === producto.id ? (data as ProductoRow) : p
      );
      setProducts(next);
      onProductsChange(next);
      setFeedback({
        type: "success",
        text: `"${producto.nombre}" ahora está ${
          !producto.activo ? "visible en el catálogo" : "oculto"
        }.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteProduct(producto: ProductoRow) {
    if (busyId) return;
    const confirmed = window.confirm(
      `¿Eliminar definitivamente "${producto.nombre}"? Si solo querés esconderlo, usá el botón Ocultar.`
    );
    if (!confirmed) return;

    setBusyId(producto.id);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("productos")
        .delete()
        .eq("id", producto.id);

      if (error) {
        setFeedback({
          type: "error",
          text: `No se pudo eliminar: ${error.message}`,
        });
        return;
      }

      const next = products.filter((p) => p.id !== producto.id);
      setProducts(next);
      onProductsChange(next);
      if (form.id === producto.id) {
        resetForm();
      }
      setFeedback({
        type: "success",
        text: `"${producto.nombre}" fue eliminado.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyProductLink(producto: ProductoRow) {
    const path = getProductPath(producto);
    const url =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedProductId(producto.id);
      window.setTimeout(() => {
        setCopiedProductId((curr) => (curr === producto.id ? null : curr));
      }, 2000);
    }
  }

  function renderColorUploader(color: GarmentColor) {
    const isNegro = color === "negro";
    const isBlanco = color === "blanco";
    const isOtro = color === "otro";
    const items = isNegro
      ? negroGallery
      : isBlanco
        ? blancoGallery
        : otroGallery;
    const inputRef = isNegro
      ? negroInputRef
      : isBlanco
        ? blancoInputRef
        : otroInputRef;
    const inputId = `product-image-upload-${color}`;
    const titleLabel = isNegro
      ? "Fotos color Negro"
      : isBlanco
        ? "Fotos color Blanco"
        : "Fotos Otro color (Camiseta)";
    const emptyButtonLabel = isNegro
      ? "Subir fotos (negro)"
      : isBlanco
        ? "Subir fotos (blanco)"
        : "Subir fotos (otro color)";

    return (
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`h-3 w-3 rounded-full border ${
                isNegro
                  ? "border-neutral-700 bg-neutral-950"
                  : isBlanco
                    ? "border-neutral-300 bg-white"
                    : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
              }`}
            />
            <label
              htmlFor={inputId}
              className="text-xs font-semibold text-neutral-900"
            >
              {titleLabel}
            </label>
          </div>
          <span className="text-[11px] font-medium text-neutral-500">
            {items.length}/{MAX_IMAGES_PER_COLOR}
          </span>
        </div>

        {isOtro && (
          <div className="mb-3">
            <input
              type="text"
              value={form.colorPersonalizado}
              onChange={(event) =>
                setForm({ ...form, colorPersonalizado: event.target.value })
              }
              placeholder="Nombre del color (ej: Titular, Azul y oro, Rojo...)"
              aria-label="Nombre del color personalizado"
              className="h-9 w-full rounded-full border border-neutral-200 bg-white px-3.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-brand focus:outline-none"
            />
          </div>
        )}

        {items.length > 0 && (
          <div className="mb-3 grid grid-cols-3 gap-2">
            {items.map((item, idx) => {
              const src = item.kind === "existing" ? item.url : item.previewUrl;
              return (
                <div
                  key={item.id}
                  className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                >
                  <div className="aspect-[4/5] w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Foto ${color} ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {idx === 0 && (
                    <span className="absolute top-1 left-1 rounded-full bg-neutral-950/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                      Portada
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeGalleryItem(color, item.id)}
                    aria-label={`Quitar foto ${color} ${idx + 1}`}
                    className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>

                  {items.length > 1 && (
                    <div className="absolute right-1 bottom-1 left-1 flex justify-between gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveGalleryItem(color, idx, -1)}
                        aria-label="Mover a la izquierda"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow transition hover:bg-white disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => moveGalleryItem(color, idx, 1)}
                        aria-label="Mover a la derecha"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow transition hover:bg-white disabled:opacity-40"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => handleFileChange(color, event)}
          className="hidden"
        />
        <label
          htmlFor={inputId}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-medium text-neutral-900 transition ${
            items.length >= MAX_IMAGES_PER_COLOR
              ? "pointer-events-none opacity-50"
              : "cursor-pointer hover:border-brand hover:text-brand"
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          {items.length === 0 ? emptyButtonLabel : "Agregar más"}
        </label>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Formulario de creación / edición */}
      <section className="lg:col-span-5">
        <div className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-neutral-950">
                {form.id ? "Editar producto" : "Nuevo producto"}
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Cargá fotos separadas para negro y blanco (frente/espalda).
              </p>
            </div>
            {form.id && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-neutral-200 px-3 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
              >
                <X className="h-3.5 w-3.5" />
                Cancelar
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {feedback && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="prod-nombre"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Nombre del modelo
              </label>
              <input
                id="prod-nombre"
                type="text"
                required
                value={form.nombre}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    nombre: nextName,
                    slug:
                      !prev.id && !slugManuallyEdited
                        ? nextName.trim()
                          ? slugifyProductName(nextName)
                          : ""
                        : prev.slug,
                  }));
                }}
                placeholder="Ej: Remera Oversize Banda 1901"
                className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="prod-slug"
                  className="block text-xs font-semibold text-neutral-700"
                >
                  Enlace del producto
                </label>
                {slugManuallyEdited && form.nombre.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlugManuallyEdited(false);
                      setForm((prev) => ({ ...prev, slug: autoSlug }));
                    }}
                    className="text-[11px] font-semibold text-brand hover:underline"
                  >
                    Regenerar
                  </button>
                )}
              </div>
              <div className="flex h-10 items-center overflow-hidden rounded-full border border-neutral-200 bg-neutral-50 focus-within:border-brand focus-within:bg-white">
                <span className="shrink-0 pl-4 pr-1 text-xs font-medium text-neutral-400">
                  /productos/
                </span>
                <input
                  id="prod-slug"
                  type="text"
                  value={
                    slugManuallyEdited
                      ? form.slug
                      : form.nombre.trim()
                        ? autoSlug
                        : ""
                  }
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setForm({ ...form, slug: e.target.value });
                  }}
                  placeholder="se-genera-del-titulo"
                  className="h-full w-full bg-transparent pr-4 text-xs font-medium text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              <p className="mt-1 pl-1 text-[11px] text-neutral-500">
                Se genera automático con tipo y color (b/n/bn). Podés editarlo si querés.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-club"
                  className="mb-1.5 block text-xs font-semibold text-neutral-700"
                >
                  Club / Categoría
                </label>
                <select
                  id="prod-club"
                  value={form.club}
                  onChange={(e) =>
                    setForm({ ...form, club: e.target.value as Club })
                  }
                  className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-950 focus:border-neutral-950 focus:bg-white focus:outline-none"
                >
                  <option value="river">River Plate</option>
                  <option value="boca">Boca Juniors</option>
                  <option value="argentina">Argentina</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prod-tipo"
                  className="mb-1.5 block text-xs font-semibold text-neutral-700"
                >
                  Tipo de prenda
                </label>
                <select
                  id="prod-tipo"
                  value={form.tipo}
                  onChange={(e) =>
                    setForm({ ...form, tipo: e.target.value as GarmentType })
                  }
                  className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-950 focus:border-neutral-950 focus:bg-white focus:outline-none"
                >
                  <option value="remera">Remera oversize</option>
                  <option value="musculosa">Musculosa</option>
                </select>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-neutral-700">
                Colores activos (auto)
              </span>
              <div className="flex h-10 items-center truncate rounded-full border border-neutral-200 bg-neutral-100/80 px-4 text-xs font-semibold text-neutral-800">
                {activeColorsSummary}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prod-precio"
                    className="mb-1.5 block text-xs font-semibold text-neutral-700"
                  >
                    Precio original ARS
                  </label>
                  <input
                    id="prod-precio"
                    type="number"
                    min={0}
                    step={1}
                    value={form.precio}
                    onChange={(e) => setForm({ ...form, precio: e.target.value })}
                    placeholder="Ej: 28000"
                    className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-precio-descuento"
                    className="mb-1.5 block text-xs font-semibold text-neutral-700"
                  >
                    Precio con descuento
                  </label>
                  <input
                    id="prod-precio-descuento"
                    type="number"
                    min={0}
                    step={1}
                    value={form.precioDescuento}
                    onChange={(e) =>
                      setForm({ ...form, precioDescuento: e.target.value })
                    }
                    placeholder="Opcional"
                    className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {form.precioDescuento.trim().length > 0 && (() => {
                const orig = form.precio.trim()
                  ? Number.parseInt(form.precio.trim(), 10)
                  : null;
                const disc = Number.parseInt(form.precioDescuento.trim(), 10);
                const preview = getProductPricing({
                  precio: orig,
                  precio_descuento: Number.isNaN(disc) ? null : disc,
                });

                if (preview.hasDiscount && preview.discountPercent !== null) {
                  return (
                    <div className="flex items-center gap-2 pl-1 text-[11px] text-neutral-600">
                      <span className="inline-flex rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                        -{preview.discountPercent}% OFF
                      </span>
                      <span>
                        Se mostrará tachado{" "}
                        <span className="line-through">
                          {formatPriceARS(preview.originalPrice)}
                        </span>
                      </span>
                    </div>
                  );
                }

                return (
                  <p className="pl-1 text-[11px] font-medium text-red-600">
                    Debe ser menor al precio original.
                  </p>
                );
              })()}
            </div>

            {/* Booleano: Camiseta versión jugador */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 transition hover:border-brand/50">
                <div>
                  <span className="block text-xs font-semibold text-neutral-950">
                    Camiseta versión jugador
                  </span>
                  <span className="block text-[11px] text-neutral-500">
                    Activá esta opción para subir fotos en otro color y definir
                    talle por talle con sus medidas.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={form.esCamisetaJugador}
                  onChange={(e) =>
                    setForm({ ...form, esCamisetaJugador: e.target.checked })
                  }
                  className="h-4 w-4 shrink-0 accent-brand"
                />
              </label>

              {form.esCamisetaJugador && (
                <div className="space-y-3.5 rounded-2xl border border-brand/30 bg-brand/[0.04] p-3.5">
                  {renderColorUploader("otro")}

                  {/* Talles y medidas disponibles uno por uno */}
                  <div className="rounded-2xl border border-neutral-200 bg-white p-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-neutral-950">
                          Talles y medidas disponibles
                        </h3>
                        <p className="text-[11px] text-neutral-500">
                          Agregá solo los talles que tenés en stock con sus
                          medidas (cm).
                        </p>
                      </div>
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                        {customSizes.length}
                      </span>
                    </div>

                    {/* Chips rápidos para sumar talles */}
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {CUSTOM_SIZE_PRESETS.map((preset) => {
                        const alreadyAdded = customSizes.some(
                          (row) => row.talle.trim().toUpperCase() === preset
                        );
                        return (
                          <button
                            key={preset}
                            type="button"
                            aria-pressed={alreadyAdded}
                            title={
                              alreadyAdded
                                ? `Quitar talle ${preset}`
                                : `Agregar talle ${preset}`
                            }
                            onClick={() => togglePresetSize(preset)}
                            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition active:scale-95 ${
                              alreadyAdded
                                ? "border-brand/40 bg-brand/10 text-brand hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                                : "border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-brand hover:bg-white hover:text-brand"
                            }`}
                          >
                            {alreadyAdded ? preset : `+ ${preset}`}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => addCustomSize("")}
                        className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-neutral-300 bg-white px-2.5 text-[11px] font-semibold text-neutral-700 transition hover:border-brand hover:text-brand"
                      >
                        <Plus className="h-3 w-3" />
                        Otro talle
                      </button>
                    </div>

                    {customSizes.length > 0 ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 px-1 text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">
                          <span>Talle</span>
                          <span>Ancho (cm)</span>
                          <span>Alto (cm)</span>
                          <span className="w-7" aria-hidden="true" />
                        </div>
                        {customSizes.map((row) => (
                          <div
                            key={row.id}
                            className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2"
                          >
                            <input
                              type="text"
                              value={row.talle}
                              onChange={(e) =>
                                updateCustomSize(
                                  row.id,
                                  "talle",
                                  e.target.value.toUpperCase()
                                )
                              }
                              placeholder="Ej: M"
                              aria-label="Talle"
                              className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-semibold text-neutral-950 uppercase placeholder:text-neutral-400 focus:border-brand focus:bg-white focus:outline-none"
                            />
                            <input
                              type="number"
                              min={1}
                              step="0.5"
                              value={row.ancho}
                              onChange={(e) =>
                                updateCustomSize(row.id, "ancho", e.target.value)
                              }
                              placeholder="Ej: 52"
                              aria-label={`Ancho talle ${row.talle || ""}`}
                              className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-brand focus:bg-white focus:outline-none"
                            />
                            <input
                              type="number"
                              min={1}
                              step="0.5"
                              value={row.alto}
                              onChange={(e) =>
                                updateCustomSize(row.id, "alto", e.target.value)
                              }
                              placeholder="Ej: 72"
                              aria-label={`Alto talle ${row.talle || ""}`}
                              className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-brand focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeCustomSize(row.id)}
                              aria-label={`Quitar talle ${row.talle || ""}`}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-3 py-2.5 text-center text-[11px] text-neutral-500">
                        Tocá un talle arriba (ej. + M o + L) para agregar sus
                        medidas.
                      </p>
                    )}

                    <p className="mt-2.5 text-[11px] text-neutral-500">
                      Solo estos talles se muestran disponibles en la web. Si se
                      agota un talle, eliminalo con la X.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Carga de fotos por color (si no subís un color, queda deshabilitado en el catálogo) */}
            <div className="space-y-3">
              {renderColorUploader("negro")}
              {renderColorUploader("blanco")}
              <p className="text-[11px] text-neutral-500">
                Si solo subís fotos en un color, el resto no se muestra al
                cliente. JPG, PNG o WEBP hasta 5 MB c/u.
              </p>
            </div>

            {/* Protección con marca de agua automática */}
            <div className="space-y-2.5 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <span className="block text-xs font-semibold text-neutral-900">
                    Aplicar marca de agua automática
                  </span>
                  <span className="block text-[11px] text-neutral-500">
                    Estampa tu logo ZF + ícono de Instagram + @zona.fann antes
                    de subir cada foto nueva.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={applyWatermark}
                  onChange={(e) => setApplyWatermark(e.target.checked)}
                  className="h-4 w-4 shrink-0 accent-neutral-950"
                />
              </label>

              {applyWatermark && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setWatermarkMode("corner")}
                    className={`h-8 rounded-full border px-3 text-[11px] font-semibold transition ${
                      watermarkMode === "corner"
                        ? "border-neutral-950 bg-neutral-950 text-white"
                        : "border-neutral-200 bg-white text-neutral-700 hover:border-brand"
                    }`}
                  >
                    Esquina inferior
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatermarkMode("corner_and_pattern")}
                    className={`h-8 rounded-full border px-3 text-[11px] font-semibold transition ${
                      watermarkMode === "corner_and_pattern"
                        ? "border-neutral-950 bg-neutral-950 text-white"
                        : "border-neutral-200 bg-white text-neutral-700 hover:border-brand"
                    }`}
                  >
                    Esquina + trama suave
                  </button>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-desc"
                className="mb-1.5 block text-xs font-semibold text-neutral-700"
              >
                Descripción (opcional)
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={form.descripcion}
                onChange={(e) =>
                  setForm({ ...form, descripcion: e.target.value })
                }
                placeholder="Detalles de calce, tela o diseño..."
                className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3">
              <div>
                <span className="block text-xs font-semibold text-neutral-900">
                  Visible en el catálogo
                </span>
                <span className="block text-[11px] text-neutral-500">
                  Si está desactivado, solo vos lo ves en el panel admin.
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                className="h-4 w-4 accent-neutral-950"
              />
            </label>

            <button
              type="submit"
              disabled={isSaving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-medium text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : form.id ? (
                "Guardar cambios"
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Crear producto
                </>
              )}
            </button>
          </form>
        </div>
      </section>

      {/* Listado de productos */}
      <section className="lg:col-span-7">
        <div className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="mb-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight text-neutral-950">
                Modelos cargados ({filteredProducts.length}
                {clubFilter !== "todos" ? ` / ${products.length}` : ""})
              </h2>
            </div>

            {/* Filtro por club (Todos, River, Boca, Argentina) */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar modelos por club"
            >
              <button
                type="button"
                onClick={() => setClubFilter("todos")}
                aria-pressed={clubFilter === "todos"}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                  clubFilter === "todos"
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-neutral-950"
                }`}
              >
                Todos
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    clubFilter === "todos"
                      ? "bg-white/20 text-white"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {products.length}
                </span>
              </button>

              {(["river", "boca", "argentina"] as const).map((clubKey) => {
                const active = clubFilter === clubKey;
                return (
                  <button
                    key={clubKey}
                    type="button"
                    onClick={() =>
                      setClubFilter((prev) =>
                        prev === clubKey ? "todos" : clubKey
                      )
                    }
                    aria-pressed={active}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                      active
                        ? "border-brand bg-neutral-950 text-white ring-2 ring-brand/30"
                        : "border-neutral-800 bg-neutral-950/90 text-neutral-200 hover:border-brand hover:text-white"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={CLUB_CREST_SRC[clubKey]}
                      alt={`Escudo de ${CLUB_SHORT_LABELS[clubKey]}`}
                      className="h-3.5 w-3.5 shrink-0 object-contain"
                    />
                    {CLUB_SHORT_LABELS[clubKey]}
                    <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {clubCounts[clubKey]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                Todavía no cargaste productos
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Usá el formulario para subir tu primer diseño.
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                No hay modelos de{" "}
                {clubFilter !== "todos" ? CLUB_LABELS[clubFilter] : "este club"}{" "}
                todavía
              </p>
              <button
                type="button"
                onClick={() => setClubFilter("todos")}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-full bg-neutral-950 px-5 text-xs font-semibold text-white transition hover:bg-brand"
              >
                Ver todos los modelos
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((producto) => {
                const isBusy = busyId === producto.id;
                const pricing = getProductPricing(producto);
                const priceLabel = formatPriceARS(pricing.effectivePrice);
                const originalPriceLabel = formatPriceARS(pricing.originalPrice);
                const photoCount = getProductImages(producto).length;
                const negroCount = producto.imagenes_por_color?.negro?.length ?? 0;
                const blancoCount = producto.imagenes_por_color?.blanco?.length ?? 0;
                const otroCount = producto.imagenes_por_color?.otro?.length ?? 0;
                const countBadges: string[] = [];
                if (negroCount > 0) countBadges.push(`N:${negroCount}`);
                if (blancoCount > 0) countBadges.push(`B:${blancoCount}`);
                if (otroCount > 0) countBadges.push(`O:${otroCount}`);

                return (
                  <div
                    key={producto.id}
                    className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      producto.activo
                        ? "border-neutral-200 bg-white"
                        : "border-neutral-200 bg-neutral-50 opacity-75"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={producto.imagen_url}
                          alt={producto.nombre}
                          className="h-full w-full object-cover"
                        />
                        {photoCount > 1 && (
                          <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded-full bg-neutral-950/80 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            <Images className="h-2.5 w-2.5" />
                            {photoCount}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-neutral-950">
                            {producto.nombre}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              producto.activo
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-neutral-200 text-neutral-600"
                            }`}
                          >
                            {producto.activo ? "Visible" : "Oculto"}
                          </span>
                          {producto.es_camiseta_jugador && (
                            <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                              Versión jugador
                            </span>
                          )}
                          {countBadges.length > 0 && (
                            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                              {countBadges.join(" · ")}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {CLUB_LABELS[producto.club]} ·{" "}
                          {getProductTypeLabel(producto)} ·{" "}
                          {producto.color === "otro" &&
                          producto.color_personalizado?.trim()
                            ? producto.color_personalizado.trim()
                            : PRODUCT_COLOR_OPTION_LABELS[producto.color]}
                          {producto.es_camiseta_jugador && (() => {
                            const list = normalizeCustomSizes(
                              producto.talles_personalizados
                            ).map((s) => s.talle);
                            return list.length > 0
                              ? ` · Talles: ${list.join(", ")}`
                              : " · Sin talles";
                          })()}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-semibold text-neutral-900">
                            {priceLabel ?? "Sin precio (A pedido)"}
                          </span>
                          {pricing.hasDiscount && originalPriceLabel && (
                            <>
                              <span className="text-neutral-400 line-through">
                                {originalPriceLabel}
                              </span>
                              <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">
                                -{pricing.discountPercent}%
                              </span>
                            </>
                          )}
                        </div>
                        {producto.slug && (
                          <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                            /productos/{producto.slug}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopyProductLink(producto)}
                        title={
                          copiedProductId === producto.id
                            ? "Enlace copiado"
                            : `Copiar ${getProductPath(producto)}`
                        }
                        aria-label={`Copiar enlace de ${producto.nombre}`}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                          copiedProductId === producto.id
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-brand"
                        }`}
                      >
                        {copiedProductId === producto.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Copiar link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleActive(producto)}
                        title={producto.activo ? "Ocultar" : "Mostrar"}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                      >
                        {producto.activo ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Ocultar</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Mostrar</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startEdit(producto)}
                        aria-label={`Editar ${producto.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => deleteProduct(producto)}
                        aria-label={`Eliminar ${producto.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
