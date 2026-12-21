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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  CLUB_LABELS,
  PRODUCT_COLOR_OPTION_LABELS,
  TIPO_LABELS,
  formatPriceARS,
  getProductImages,
} from "@/lib/stock";
import type {
  Club,
  GarmentType,
  ProductColorOption,
  ProductoRow,
} from "@/types/database";

interface ProductsManagerPanelProps {
  initialProducts: ProductoRow[];
  onProductsChange: (next: ProductoRow[]) => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGES_PER_PRODUCT = 6;

type GalleryItem =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; id: string; file: File; previewUrl: string };

interface FormState {
  id: string | null;
  nombre: string;
  club: Club;
  tipo: GarmentType;
  color: ProductColorOption;
  precio: string;
  descripcion: string;
  activo: boolean;
}

const EMPTY_FORM: FormState = {
  id: null,
  nombre: "",
  club: "river",
  tipo: "remera",
  color: "ambos",
  precio: "",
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

export function ProductsManagerPanel({
  initialProducts,
  onProductsChange,
}: ProductsManagerPanelProps) {
  const [products, setProducts] = useState<ProductoRow[]>(initialProducts);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function resetForm() {
    revokeGalleryBlobs(gallery);
    setForm(EMPTY_FORM);
    setGallery([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function startEdit(producto: ProductoRow) {
    revokeGalleryBlobs(gallery);
    const existingImages = getProductImages(producto);
    setForm({
      id: producto.id,
      nombre: producto.nombre,
      club: producto.club,
      tipo: producto.tipo,
      color: producto.color,
      precio: producto.precio !== null ? String(producto.precio) : "",
      descripcion: producto.descripcion ?? "",
      activo: producto.activo,
    });
    setGallery(
      existingImages.map((url, idx) => ({
        kind: "existing",
        id: `existing-${producto.id}-${idx}`,
        url,
      }))
    );
    setFeedback(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setFeedback(null);
    const remainingSlots = MAX_IMAGES_PER_PRODUCT - gallery.length;
    if (remainingSlots <= 0) {
      setFeedback({
        type: "error",
        text: `Podés subir hasta ${MAX_IMAGES_PER_PRODUCT} fotos por modelo.`,
      });
      event.target.value = "";
      return;
    }

    const incoming = Array.from(fileList);
    const added: GalleryItem[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      if (added.length >= remainingSlots) {
        errors.push(`Se alcanzó el máximo de ${MAX_IMAGES_PER_PRODUCT} fotos.`);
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
        id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (added.length > 0) {
      setGallery((prev) => [...prev, ...added]);
    }
    if (errors.length > 0) {
      setFeedback({
        type: "error",
        text: errors.join(" "),
      });
    }

    event.target.value = "";
  }

  function removeGalleryItem(id: string) {
    setGallery((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.kind === "new") {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function moveGalleryItem(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    setGallery((prev) => {
      if (nextIndex < 0 || nextIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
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

    if (gallery.length === 0) {
      setFeedback({
        type: "error",
        text: "Subí al menos una imagen del producto.",
      });
      return;
    }

    const parsedPrecio = form.precio.trim()
      ? Number.parseInt(form.precio.trim(), 10)
      : null;
    if (parsedPrecio !== null && (Number.isNaN(parsedPrecio) || parsedPrecio < 0)) {
      setFeedback({
        type: "error",
        text: "El precio debe ser un número entero mayor o igual a 0.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const finalUrls: string[] = [];

      for (const item of gallery) {
        if (item.kind === "existing") {
          finalUrls.push(item.url);
          continue;
        }

        const ext =
          item.file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
          "jpg";
        const uniquePath = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("productos")
          .upload(uniquePath, item.file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          setFeedback({
            type: "error",
            text: `Error al subir "${item.file.name}" a Storage: ${uploadError.message}`,
          });
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("productos").getPublicUrl(uniquePath);

        finalUrls.push(publicUrl);
      }

      const payload = {
        nombre: cleanName,
        club: form.club,
        tipo: form.tipo,
        color: form.color,
        imagen_url: finalUrls[0],
        imagenes_urls: finalUrls,
        precio: parsedPrecio,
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
            text: `No se pudo guardar los cambios: ${error.message}`,
          });
          return;
        }

        const next = products.map((p) =>
          p.id === form.id ? (data as ProductoRow) : p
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
            text: `No se pudo crear el producto: ${error.message}`,
          });
          return;
        }

        const next = [data as ProductoRow, ...products];
        setProducts(next);
        onProductsChange(next);
        resetForm();
        setFeedback({
          type: "success",
          text: `Producto "${cleanName}" creado y publicado (${finalUrls.length} ${
            finalUrls.length === 1 ? "foto" : "fotos"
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
                Subí 1 o hasta {MAX_IMAGES_PER_PRODUCT} fotos (ej. frente y
                espalda).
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

            {/* Subida de 1 o varias imágenes */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-xs font-semibold text-neutral-700">
                  Fotos del modelo (frente, espalda, detalles)
                </label>
                <span className="text-[11px] font-medium text-neutral-500">
                  {gallery.length}/{MAX_IMAGES_PER_PRODUCT}
                </span>
              </div>

              {gallery.length > 0 && (
                <div className="mb-3 grid grid-cols-3 gap-2.5">
                  {gallery.map((item, idx) => {
                    const src =
                      item.kind === "existing" ? item.url : item.previewUrl;
                    return (
                      <div
                        key={item.id}
                        className="group relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100"
                      >
                        <div className="aspect-[4/5] w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Foto ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 rounded-full bg-neutral-950/90 px-2 py-0.5 text-[9px] font-semibold text-white">
                            Principal
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => removeGalleryItem(item.id)}
                          aria-label={`Quitar foto ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow transition hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>

                        {gallery.length > 1 && (
                          <div className="absolute right-1.5 bottom-1.5 left-1.5 flex justify-between gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGalleryItem(idx, -1)}
                              aria-label="Mover a la izquierda"
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow transition hover:bg-white disabled:opacity-40"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === gallery.length - 1}
                              onClick={() => moveGalleryItem(idx, 1)}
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

              <div className="space-y-1.5">
                <input
                  ref={fileInputRef}
                  id="product-image-upload"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="product-image-upload"
                  className={`inline-flex h-9 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 text-xs font-medium text-neutral-900 transition ${
                    gallery.length >= MAX_IMAGES_PER_PRODUCT
                      ? "pointer-events-none opacity-50"
                      : "cursor-pointer hover:bg-neutral-50"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {gallery.length === 0 ? "Subir fotos" : "Agregar más fotos"}
                </label>
                <p className="text-[11px] text-neutral-500">
                  La primera foto es la portada del catálogo. JPG, PNG o WEBP
                  hasta 5 MB c/u.
                </p>
              </div>
            </div>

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
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej: Remera Oversize Banda 1901"
                className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:bg-white focus:outline-none"
              />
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-color"
                  className="mb-1.5 block text-xs font-semibold text-neutral-700"
                >
                  Color disponible
                </label>
                <select
                  id="prod-color"
                  value={form.color}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      color: e.target.value as ProductColorOption,
                    })
                  }
                  className="h-10 w-full rounded-full border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-950 focus:border-neutral-950 focus:bg-white focus:outline-none"
                >
                  <option value="ambos">Negro y Blanco</option>
                  <option value="negro">Solo Negro</option>
                  <option value="blanco">Solo Blanco</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="prod-precio"
                  className="mb-1.5 block text-xs font-semibold text-neutral-700"
                >
                  Precio ARS (opcional)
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
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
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
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-neutral-950">
              Modelos cargados ({products.length})
            </h2>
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
          ) : (
            <div className="space-y-3">
              {products.map((producto) => {
                const isBusy = busyId === producto.id;
                const priceLabel = formatPriceARS(producto.precio);
                const photoCount = getProductImages(producto).length;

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
                          {photoCount > 1 && (
                            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                              {photoCount} fotos
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {CLUB_LABELS[producto.club]} ·{" "}
                          {TIPO_LABELS[producto.tipo]} ·{" "}
                          {PRODUCT_COLOR_OPTION_LABELS[producto.color]}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-neutral-700">
                          {priceLabel ?? "Sin precio (A pedido)"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:justify-end">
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
