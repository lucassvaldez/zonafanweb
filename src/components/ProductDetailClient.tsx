"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Link2,
  Package,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Clock,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { copyTextToClipboard, getProductPath } from "@/lib/slug";
import {
  CLUB_CREST_SRC,
  CLUB_LABELS,
  CLUB_SHORT_LABELS,
  formatMeasurementsSummary,
  formatPriceARS,
  getAvailableColorsForProduct,
  getColorDisplayLabel,
  getProductImagesForColor,
  getProductPricing,
  getProductSizeMeasurements,
  getProductSizes,
  getProductTypeLabel,
  hasAnyStockForProductColor,
  isProductVariantInStock,
  normalizeCustomSizes,
} from "@/lib/stock";
import type {
  CustomProductSize,
  GarmentColor,
  ProductoRow,
  StockBaseRow,
} from "@/types/database";

interface ProductDetailClientProps {
  producto: ProductoRow;
  related: readonly ProductoRow[];
  stockBase: readonly StockBaseRow[];
}

export function ProductDetailClient({
  producto,
  related,
  stockBase,
}: ProductDetailClientProps) {
  const { addItem, openCart } = useCart();
  const [liveStock, setLiveStock] = useState<readonly StockBaseRow[]>(stockBase);
  const [liveCustomSizes, setLiveCustomSizes] = useState<readonly CustomProductSize[]>(
    () => normalizeCustomSizes(producto.talles_personalizados)
  );

  // Refresco silencioso del stock base (o talles de camiseta jugador) en vivo al montar
  // (mantiene el render inicial instantáneo gracias a `revalidate = 30`).
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;

    const supabase = createClient();
    const stockPromise = supabase
      .from("stock_base")
      .select("id, tipo, color, talle_real, disponible, updated_at");

    if (producto.es_camiseta_jugador) {
      const productPromise = supabase
        .from("productos")
        .select("talles_personalizados")
        .eq("id", producto.id)
        .maybeSingle();

      Promise.all([stockPromise, productPromise]).then(([stockRes, prodRes]) => {
        if (cancelled) return;
        if (!stockRes.error && Array.isArray(stockRes.data)) {
          setLiveStock(stockRes.data as StockBaseRow[]);
        }
        if (!prodRes.error && prodRes.data) {
          setLiveCustomSizes(
            normalizeCustomSizes(
              (prodRes.data as { talles_personalizados?: unknown })
                .talles_personalizados
            )
          );
        }
      });
    } else {
      stockPromise.then(({ data, error }) => {
        if (!cancelled && !error && Array.isArray(data)) {
          setLiveStock(data as StockBaseRow[]);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [producto.id, producto.es_camiseta_jugador]);

  const liveProducto = useMemo<ProductoRow>(
    () =>
      producto.es_camiseta_jugador
        ? { ...producto, talles_personalizados: [...liveCustomSizes] }
        : producto,
    [producto, liveCustomSizes]
  );

  const availableColors = useMemo(
    () =>
      getAvailableColorsForProduct(producto.color, producto.imagenes_por_color),
    [producto.color, producto.imagenes_por_color]
  );

  const defaultColor = useMemo<GarmentColor>(() => {
    return (
      availableColors.find((color) =>
        hasAnyStockForProductColor(liveStock, liveProducto, color)
      ) ?? availableColors[0]
    );
  }, [availableColors, liveProducto, liveStock]);

  const [selectedColor, setSelectedColor] = useState<GarmentColor>(defaultColor);

  const images = useMemo(
    () => getProductImagesForColor(producto, selectedColor),
    [producto, selectedColor]
  );
  const [imageState, setImageState] = useState<{
    id: string;
    color: GarmentColor;
    index: number;
  }>({
    id: producto.id,
    color: defaultColor,
    index: 0,
  });
  const activeImageIndex =
    imageState.id === producto.id &&
    imageState.color === selectedColor &&
    imageState.index < images.length
      ? imageState.index
      : 0;
  const hasMultipleImages = images.length > 1;

  function setActiveImageIndex(nextIndex: number) {
    setImageState({ id: producto.id, color: selectedColor, index: nextIndex });
  }

  const sizes = useMemo(() => getProductSizes(liveProducto), [liveProducto]);

  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const colorHasStock = hasAnyStockForProductColor(
    liveStock,
    liveProducto,
    selectedColor
  );

  const [justAdded, setJustAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [openDetails, setOpenDetails] = useState(true);
  const [openShipping, setOpenShipping] = useState(true);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  const effectiveSize = useMemo<string | null>(() => {
    if (
      selectedSize &&
      isProductVariantInStock(
        liveStock,
        liveProducto,
        selectedColor,
        selectedSize
      )
    ) {
      return selectedSize;
    }
    return null;
  }, [selectedColor, selectedSize, liveProducto, liveStock]);

  const effectiveMeasurementsSummary = useMemo(
    () =>
      effectiveSize
        ? formatMeasurementsSummary(
            getProductSizeMeasurements(liveProducto, effectiveSize)
          )
        : null,
    [effectiveSize, liveProducto]
  );

  const pricing = getProductPricing(producto);
  const formattedPrice = formatPriceARS(pricing.effectivePrice);
  const formattedOriginalPrice = formatPriceARS(pricing.originalPrice);

  function handleColorChange(color: GarmentColor) {
    setSelectedColor(color);
    setImageState({ id: producto.id, color, index: 0 });
    if (
      selectedSize &&
      !isProductVariantInStock(liveStock, liveProducto, color, selectedSize)
    ) {
      setSelectedSize(null);
    }
  }

  function handleAddToOrder() {
    if (!effectiveSize) return;
    addItem({
      producto: liveProducto,
      color: selectedColor,
      talleVisible: effectiveSize,
    });
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  async function handleCopyLink() {
    const path = getProductPath(producto);
    const url =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Ruta de navegación"
        className="mb-6 flex items-center gap-2 text-xs text-neutral-500"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium text-neutral-700 transition hover:text-neutral-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Catálogo
        </Link>
        <span>/</span>
        <Link
          href={`/?club=${producto.club}`}
          prefetch={false}
          className="transition hover:text-neutral-950"
        >
          {CLUB_LABELS[producto.club]}
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-neutral-950">
          {producto.nombre}
        </span>
      </nav>

      {/* Layout principal 2 columnas */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Columna izquierda: Galería (1 o varias imágenes: frente / espalda) */}
        <div className="lg:col-span-7">
          <div
            onContextMenu={(event) => event.preventDefault()}
            onDragStart={(event) => event.preventDefault()}
            className="protected-media relative overflow-hidden rounded-3xl bg-neutral-100 select-none"
          >
            {/* Barras de progreso discretas arriba cuando hay varias fotos */}
            {hasMultipleImages && (
              <div className="absolute top-3 right-3 left-3 z-10 flex gap-1.5">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`Ir a foto ${idx + 1}`}
                    className={`h-1 flex-1 rounded-full transition ${
                      idx === activeImageIndex
                        ? "bg-brand shadow-xs"
                        : "bg-black/25 hover:bg-black/40"
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="aspect-[4/5] w-full sm:aspect-square lg:aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[activeImageIndex] ?? producto.imagen_url}
                alt={`${producto.nombre}${
                  hasMultipleImages ? ` - foto ${activeImageIndex + 1}` : ""
                }`}
                draggable={false}
                className="protected-media pointer-events-none h-full w-full object-cover select-none"
              />
            </div>

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex(
                      (activeImageIndex - 1 + images.length) % images.length
                    )
                  }
                  aria-label="Foto anterior"
                  className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-950 shadow-md backdrop-blur-xs transition hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIndex((activeImageIndex + 1) % images.length)
                  }
                  aria-label="Siguiente foto"
                  className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-950 shadow-md backdrop-blur-xs transition hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute right-4 bottom-4 rounded-full bg-neutral-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  {activeImageIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {/* Tira de miniaturas (referencia visual) */}
          {hasMultipleImages && (
            <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
              {images.map((url, idx) => {
                const isActive = idx === activeImageIndex;
                return (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    onContextMenu={(event) => event.preventDefault()}
                    onDragStart={(event) => event.preventDefault()}
                    aria-label={`Ver foto ${idx + 1}`}
                    aria-current={isActive ? "true" : undefined}
                    className={`protected-media aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-100 transition select-none ${
                      isActive
                        ? "ring-2 ring-brand ring-offset-2"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${producto.nombre} miniatura ${idx + 1}`}
                      draggable={false}
                      className="protected-media pointer-events-none h-full w-full object-cover select-none"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Columna derecha: Detalles y selectores */}
        <div className="flex flex-col lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-950/90 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={CLUB_CREST_SRC[producto.club]}
                  alt={`Escudo de ${CLUB_LABELS[producto.club]}`}
                  className="h-4 w-4 shrink-0 object-contain"
                />
                {CLUB_LABELS[producto.club]}
              </span>
              <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700">
                {getProductTypeLabel(producto)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                copiedLink
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-brand"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Enlace copiado
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Copiar enlace
                </>
              )}
            </button>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            {producto.nombre}
          </h1>

          {pricing.hasDiscount && formattedOriginalPrice ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <p className="text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
                {formattedPrice}
              </p>
              <span className="text-base font-medium text-neutral-400 line-through sm:text-lg">
                {formattedOriginalPrice}
              </span>
              <span className="inline-flex items-center rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                -{pricing.discountPercent}% OFF
              </span>
            </div>
          ) : (
            <p className="mt-2 text-2xl font-bold tracking-tight text-neutral-950">
              {formattedPrice ?? "Producción a pedido"}
            </p>
          )}

          {/* Aviso tipo píldora estilo referencia */}
          <div className="mt-5 flex items-center gap-2.5 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700">
            <Clock className="h-4 w-4 shrink-0 text-brand" />
            <span>
              Stock actualizado en vivo sobre prenda lisa base · Pedido directo
              por WhatsApp
            </span>
          </div>

          {/* Selector de Color (solo si tiene más de un color; si es único, lo informa limpio) */}
          {availableColors.length > 1 ? (
            <div className="mt-7">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-600">Elegí color</span>
                <span className="font-semibold text-neutral-950">
                  {getColorDisplayLabel(selectedColor, producto.color_personalizado)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {availableColors.map((color) => {
                  const active = selectedColor === color;
                  const available = hasAnyStockForProductColor(
                    liveStock,
                    liveProducto,
                    color
                  );
                  const colorText = getColorDisplayLabel(
                    color,
                    producto.color_personalizado
                  );
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleColorChange(color)}
                      className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition active:scale-95 ${
                        active
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-200 bg-white text-neutral-900 hover:border-brand"
                      } ${!available ? "opacity-55" : ""}`}
                      aria-pressed={active}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border ${
                          color === "negro"
                            ? "border-neutral-500 bg-neutral-900"
                            : color === "blanco"
                              ? "border-neutral-300 bg-white"
                              : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
                        }`}
                      />
                      {colorText}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-7 flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs">
              <span className="font-medium text-neutral-600">Color</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-950">
                <span
                  className={`h-3 w-3 rounded-full border ${
                    selectedColor === "negro"
                      ? "border-neutral-600 bg-neutral-950"
                      : selectedColor === "blanco"
                        ? "border-neutral-300 bg-white"
                        : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
                  }`}
                />
                {getColorDisplayLabel(selectedColor, producto.color_personalizado)}
              </span>
            </div>
          )}

          {/* Selector de Talle */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-600">Elegí talle</span>
                {effectiveSize && (
                  <span className="font-semibold text-neutral-950">
                    {effectiveSize}
                    {effectiveMeasurementsSummary
                      ? ` · ${effectiveMeasurementsSummary}`
                      : ""}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="inline-flex items-center gap-1 font-semibold text-brand underline underline-offset-2 transition hover:text-brand-hover"
              >
                <Ruler className="h-3.5 w-3.5" />
                Guía de talles
              </button>
            </div>

            {sizes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-xs text-neutral-500">
                Sin talles disponibles en este momento.
              </div>
            ) : (
              <div
                className={
                  sizes.length === 5
                    ? "grid grid-cols-5 gap-2"
                    : "flex flex-wrap gap-2"
                }
              >
                {sizes.map((size) => {
                  const inStock = isProductVariantInStock(
                    liveStock,
                    liveProducto,
                    selectedColor,
                    size
                  );
                  const active = effectiveSize === size && inStock;

                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!inStock}
                      onClick={() =>
                        setSelectedSize((prev) => (prev === size ? null : size))
                      }
                      aria-pressed={active}
                      className={`h-11 rounded-full border text-sm font-medium transition active:scale-95 ${
                        sizes.length !== 5 ? "min-w-[54px] px-4" : ""
                      } ${
                        active
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : inStock
                            ? "border-neutral-200 bg-white text-neutral-950 hover:border-neutral-400"
                            : "cursor-not-allowed border-neutral-100 bg-neutral-50 text-neutral-300 line-through"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* CTA principal */}
          <button
            type="button"
            onClick={handleAddToOrder}
            disabled={!effectiveSize}
            className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-medium text-white transition hover:bg-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:border disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:active:scale-100"
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Agregado al pedido
              </>
            ) : effectiveSize ? (
              <>
                <ShoppingBag className="h-4 w-4" />
                Agregar al pedido
              </>
            ) : colorHasStock ? (
              "Elegí un talle para agregar"
            ) : (
              "Sin stock disponible en este color"
            )}
          </button>

          {/* Acordeón 1: Descripción y Calce */}
          <div className="mt-6 space-y-3">
            <div className="rounded-2xl border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() => setOpenDetails((prev) => !prev)}
                aria-expanded={openDetails}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-neutral-950"
              >
                <span>Detalles y Calce</span>
                <ChevronDown
                  className={`h-4 w-4 text-neutral-500 transition-transform ${
                    openDetails ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openDetails && (
                <div className="border-t border-neutral-100 px-5 py-4 text-xs leading-relaxed text-neutral-600">
                  {producto.descripcion ? (
                    <p>{producto.descripcion}</p>
                  ) : producto.es_camiseta_jugador ? (
                    <p>
                      Camiseta versión jugador de {CLUB_LABELS[producto.club]}.
                      Stock por talle único con medidas reales verificadas en
                      la guía de talles.
                    </p>
                  ) : producto.tipo === "remera" ? (
                    <p>
                      Remera oversize de algodón peinado de corte amplio y
                      hombros caídos. Estampado a pedido con diseño exclusivo de{" "}
                      {CLUB_LABELS[producto.club]} por Zona Fan.
                    </p>
                  ) : (
                    <p>
                      Musculosa urbana de calce cómodo estampada a pedido.
                      Disponible en negro y blanco, talles S al 2XL.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Acordeón 2: Pedidos y Envíos */}
            <div className="rounded-2xl border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() => setOpenShipping((prev) => !prev)}
                aria-expanded={openShipping}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-neutral-950"
              >
                <span>Pedidos y Envíos</span>
                <ChevronDown
                  className={`h-4 w-4 text-neutral-500 transition-transform ${
                    openShipping ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openShipping && (
                <div className="grid grid-cols-2 gap-4 border-t border-neutral-100 px-5 py-4">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
                      <WhatsAppIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] text-neutral-500">Modalidad</p>
                      <p className="text-xs font-semibold text-neutral-950">
                        Vía WhatsApp
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
                      <Package className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] text-neutral-500">Producción</p>
                      <p className="text-xs font-semibold text-neutral-950">
                        A pedido
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
                      <Truck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] text-neutral-500">Entrega</p>
                      <p className="text-xs font-semibold text-neutral-950">
                        A coordinar
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] text-neutral-500">Stock</p>
                      <p className="text-xs font-semibold text-neutral-950">
                        Verificado en vivo
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* También te puede gustar (sin reseñas ni estrellas) */}
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-center text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            También te puede gustar
          </h2>

          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
            {related.map((item, idx) => {
              const itemPricing = getProductPricing(item);
              const itemPrice = formatPriceARS(itemPricing.effectivePrice);
              const itemOriginalPrice = formatPriceARS(itemPricing.originalPrice);
              return (
                <RevealOnScroll key={item.id} delayMs={idx * 70}>
                  <Link
                    href={getProductPath(item)}
                    prefetch={true}
                    className="group block transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div
                      onContextMenu={(event) => event.preventDefault()}
                      onDragStart={(event) => event.preventDefault()}
                      className="protected-media relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-neutral-100 select-none"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imagen_url}
                        alt={item.nombre}
                        loading="lazy"
                        draggable={false}
                        className="protected-media pointer-events-none h-full w-full object-cover transition duration-500 select-none group-hover:scale-[1.03]"
                      />
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-950/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={CLUB_CREST_SRC[item.club]}
                          alt={`Escudo de ${CLUB_SHORT_LABELS[item.club]}`}
                          className="h-3.5 w-3.5 shrink-0 object-contain"
                        />
                        {CLUB_SHORT_LABELS[item.club]}
                      </span>
                      {itemPricing.hasDiscount &&
                        itemPricing.discountPercent !== null && (
                          <span className="absolute bottom-3 left-3 inline-flex items-center rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                            -{itemPricing.discountPercent}% OFF
                          </span>
                        )}
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-neutral-950 group-hover:underline">
                      {item.nombre}
                    </h3>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="truncate">{getProductTypeLabel(item)}</span>
                      <div className="flex shrink-0 items-baseline gap-1.5">
                        {itemPricing.hasDiscount && itemOriginalPrice && (
                          <span className="text-[11px] text-neutral-400 line-through">
                            {itemOriginalPrice}
                          </span>
                        )}
                        <span className="font-semibold text-neutral-900">
                          {itemPrice ?? "A pedido"}
                        </span>
                      </div>
                    </div>
                  </Link>
                </RevealOnScroll>
              );
            })}
          </div>
        </section>
      )}
      <SizeGuideModal
        open={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
        highlightSize={effectiveSize}
        customSizes={producto.es_camiseta_jugador ? liveCustomSizes : null}
        subtitle={
          producto.es_camiseta_jugador
            ? `${producto.nombre} · Medidas reales (cm)`
            : null
        }
      />
    </div>
  );
}
