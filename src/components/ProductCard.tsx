"use client";

import { useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Link2, Ruler, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { copyTextToClipboard, getProductPath } from "@/lib/slug";
import {
  CLUB_CREST_SRC,
  CLUB_SHORT_LABELS,
  formatPriceARS,
  getAvailableColorsForProduct,
  getColorDisplayLabel,
  getProductImagesForColor,
  getProductPricing,
  getProductSizes,
  getProductTypeLabel,
  hasAnyStockForProductColor,
  isProductVariantInStock,
} from "@/lib/stock";
import type {
  GarmentColor,
  ProductoRow,
  StockBaseRow,
} from "@/types/database";

interface ProductCardProps {
  producto: ProductoRow;
  stockBase: readonly StockBaseRow[];
  onOpenSizeGuide?: (size: string | null, producto?: ProductoRow) => void;
}

export function ProductCard({
  producto,
  stockBase,
  onOpenSizeGuide,
}: ProductCardProps) {
  const { addItem, openCart } = useCart();

  const availableColors = useMemo(
    () =>
      getAvailableColorsForProduct(producto.color, producto.imagenes_por_color),
    [producto.color, producto.imagenes_por_color]
  );

  const defaultColor = useMemo<GarmentColor>(() => {
    const firstWithStock = availableColors.find((color) =>
      hasAnyStockForProductColor(stockBase, producto, color)
    );
    return firstWithStock ?? availableColors[0];
  }, [availableColors, producto, stockBase]);

  const [selectedColor, setSelectedColor] = useState<GarmentColor>(defaultColor);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const images = useMemo(
    () => getProductImagesForColor(producto, selectedColor),
    [producto, selectedColor]
  );
  const hasMultipleImages = images.length > 1;
  const safeImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const sizes = useMemo(() => getProductSizes(producto), [producto]);

  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const [justAdded, setJustAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const productPath = getProductPath(producto);

  const colorHasStock = hasAnyStockForProductColor(
    stockBase,
    producto,
    selectedColor
  );

  const effectiveSize = useMemo<string | null>(() => {
    if (
      selectedSize &&
      isProductVariantInStock(stockBase, producto, selectedColor, selectedSize)
    ) {
      return selectedSize;
    }
    return null;
  }, [selectedColor, selectedSize, producto, stockBase]);

  const pricing = getProductPricing(producto);
  const formattedPrice = formatPriceARS(pricing.effectivePrice);
  const formattedOriginalPrice = formatPriceARS(pricing.originalPrice);

  function handlePrevImage(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  function handleNextImage(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  }

  function handleDotClick(event: MouseEvent<HTMLButtonElement>, idx: number) {
    event.preventDefault();
    event.stopPropagation();
    setActiveImageIndex(idx);
  }

  function handleColorChange(
    event: MouseEvent<HTMLButtonElement>,
    color: GarmentColor
  ) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedColor(color);
    setActiveImageIndex(0);

    if (
      selectedSize &&
      !isProductVariantInStock(stockBase, producto, color, selectedSize)
    ) {
      setSelectedSize(null);
    }
  }

  function handleAddToOrder() {
    if (!effectiveSize) return;
    addItem({
      producto,
      color: selectedColor,
      talleVisible: effectiveSize,
    });
    setJustAdded(true);
    openCart();
    window.setTimeout(() => setJustAdded(false), 1600);
  }

  async function handleCopyLink(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${productPath}`
        : productPath;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  }

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-neutral-200/90 bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_38px_rgba(0,0,0,0.1)] sm:rounded-[28px] sm:p-3.5">
      {/* Imagen (cambia según el color seleccionado) */}
      <Link
        href={productPath}
        prefetch={true}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        className="protected-media relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-neutral-100 select-none sm:rounded-2xl"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[safeImageIndex] ?? producto.imagen_url}
          alt={`${producto.nombre} - ${getColorDisplayLabel(selectedColor, producto.color_personalizado)}`}
          loading="lazy"
          draggable={false}
          className={`protected-media pointer-events-none h-full w-full object-cover transition duration-500 select-none ${
            hasMultipleImages && safeImageIndex === 0
              ? "md:group-hover:opacity-0"
              : "group-hover:scale-[1.03]"
          }`}
        />

        {/* Preview rápido de la 2da foto (ej. espalda) en hover desktop */}
        {hasMultipleImages && safeImageIndex === 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={images[1]}
            alt={`${producto.nombre} - vista alternativa`}
            loading="lazy"
            draggable={false}
            aria-hidden="true"
            className="protected-media pointer-events-none absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-500 select-none md:block md:group-hover:opacity-100"
          />
        )}

        {/* Pill oscura de club con escudo (arriba izquierda) */}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-neutral-950/80 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md sm:top-3 sm:left-3 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={CLUB_CREST_SRC[producto.club]}
            alt={`Escudo de ${CLUB_SHORT_LABELS[producto.club]}`}
            className="h-3 w-3 shrink-0 object-contain sm:h-3.5 sm:w-3.5"
          />
          {CLUB_SHORT_LABELS[producto.club]}
        </span>

        {/* Pill de porcentaje de descuento (abajo izquierda) */}
        {pricing.hasDiscount && pricing.discountPercent !== null && (
          <span
            className={`absolute left-2 inline-flex items-center rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow-sm sm:left-3 sm:px-2.5 sm:py-1 sm:text-[11px] ${
              hasMultipleImages ? "bottom-9 sm:bottom-10" : "bottom-2 sm:bottom-3"
            }`}
          >
            <span className="sm:hidden">-{pricing.discountPercent}%</span>
            <span className="hidden sm:inline">-{pricing.discountPercent}% OFF</span>
          </span>
        )}

        {/* Swatches circulares de color (solo si el modelo tiene ambos colores) */}
        {availableColors.length > 1 && (
          <div
            className="absolute top-2 right-2 flex items-center gap-1 rounded-full border border-black/5 bg-white/85 px-1.5 py-1 shadow-sm backdrop-blur-xs sm:top-3 sm:right-3 sm:gap-1.5 sm:px-2 sm:py-1.5"
            role="group"
            aria-label="Elegir color"
          >
            {availableColors.map((color) => {
              const active = selectedColor === color;
              const available = hasAnyStockForProductColor(
                stockBase,
                producto,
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
                  onClick={(event) => handleColorChange(event, color)}
                  title={`Color ${colorText}${!available ? " (sin stock)" : ""}`}
                  aria-label={`Color ${colorText}`}
                  aria-pressed={active}
                  className={`h-3.5 w-3.5 rounded-full border transition active:scale-95 sm:h-4 sm:w-4 ${
                    color === "negro"
                      ? "border-neutral-700 bg-neutral-950"
                      : color === "blanco"
                        ? "border-neutral-300 bg-white"
                        : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
                  } ${
                    active
                      ? "ring-2 ring-brand ring-offset-1"
                      : "hover:scale-110"
                  } ${!available ? "opacity-45" : ""}`}
                />
              );
            })}
          </div>
        )}

        {/* Controles multi-foto */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Foto anterior"
              className="absolute top-1/2 left-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm transition hover:bg-white sm:left-2 sm:h-7 sm:w-7 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Siguiente foto"
              className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm transition hover:bg-white sm:right-2 sm:h-7 sm:w-7 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2 py-1 backdrop-blur-xs">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(event) => handleDotClick(event, idx)}
                  aria-label={`Ver foto ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safeImageIndex
                      ? "w-4 bg-white"
                      : "w-1.5 bg-white/60 hover:bg-white/90"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {!colorHasStock && (
          <span
            className={`absolute right-3 rounded-full bg-neutral-950/85 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase ${
              hasMultipleImages ? "bottom-10" : "bottom-3"
            }`}
          >
            Sin stock ({getColorDisplayLabel(selectedColor, producto.color_personalizado)})
          </span>
        )}
      </Link>

      {/* Cuerpo estilo card de referencia */}
      <div className="mt-2.5 flex flex-1 flex-col px-0.5 sm:mt-4">
        {/* Título + Precio */}
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
          <Link
            href={productPath}
            prefetch={false}
            className="line-clamp-1 text-[13px] font-bold tracking-tight text-neutral-950 transition hover:text-brand sm:text-[15px]"
          >
            {producto.nombre}
          </Link>
          <div className="flex shrink-0 items-baseline gap-1.5">
            {pricing.hasDiscount && formattedOriginalPrice && (
              <span className="text-[11px] font-medium text-neutral-400 line-through sm:text-xs">
                {formattedOriginalPrice}
              </span>
            )}
            <span className="text-[13px] font-bold tracking-tight text-neutral-950 sm:text-[15px]">
              {formattedPrice ?? "A pedido"}
            </span>
          </div>
        </div>

        {/* Subtítulo tipo de prenda */}
        <p className="mt-0.5 truncate text-[11px] text-neutral-500 sm:text-xs">
          {getProductTypeLabel(producto)} ·{" "}
          {getColorDisplayLabel(selectedColor, producto.color_personalizado)}
        </p>

        {/* Encabezado talle + Guía de talles */}
        <div className="mt-2.5 flex items-center justify-between gap-1.5 sm:mt-4 sm:gap-2">
          <span className="text-[11px] font-semibold text-neutral-900 sm:text-xs">
            <span className="sm:hidden">Talle</span>
            <span className="hidden sm:inline">Elegir talle</span>
          </span>
          {onOpenSizeGuide && (
            <button
              type="button"
              onClick={() => onOpenSizeGuide(effectiveSize, producto)}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-600 underline underline-offset-2 transition hover:text-brand sm:text-[11px]"
            >
              <Ruler className="h-3 w-3" />
              <span className="sm:hidden">Guía</span>
              <span className="hidden sm:inline">Guía de talles</span>
            </button>
          )}
        </div>

        {/* Selector de talle (cajas redondeadas estilo referencia) */}
        {sizes.length === 0 ? (
          <div className="mt-2 rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-2 py-1.5 text-center text-[10px] font-medium text-neutral-400 sm:mt-2.5 sm:rounded-xl sm:py-2 sm:text-xs">
            Sin talles cargados
          </div>
        ) : (
          <div
            className={
              sizes.length === 5
                ? "mt-2 grid grid-cols-5 gap-1 sm:mt-2.5 sm:gap-1.5"
                : "mt-2 flex flex-wrap gap-1 sm:mt-2.5 sm:gap-1.5"
            }
          >
            {sizes.map((size) => {
              const inStock = isProductVariantInStock(
                stockBase,
                producto,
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
                  className={`h-7 rounded-lg text-[10px] font-semibold tracking-tighter transition active:scale-95 sm:h-9 sm:rounded-xl sm:text-xs sm:tracking-normal ${
                    sizes.length !== 5 ? "min-w-[36px] px-2 sm:min-w-[44px] sm:px-3" : ""
                  } ${
                    active
                      ? "border-2 border-neutral-950 bg-white text-neutral-950 shadow-xs"
                      : inStock
                        ? "border border-neutral-200/80 bg-neutral-50/70 text-neutral-800 hover:border-brand hover:bg-white"
                        : "cursor-not-allowed border border-neutral-100 bg-neutral-50/40 text-neutral-300 line-through"
                  }`}
                  aria-label={`Talle ${size}${!inStock ? " sin stock" : ""}`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        )}

        {/* Botón CTA + Copiar enlace */}
        <div className="mt-2.5 flex items-center gap-1.5 sm:mt-4 sm:gap-2">
          <button
            type="button"
            onClick={handleAddToOrder}
            disabled={!effectiveSize}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-950 text-[11px] font-semibold text-white transition hover:bg-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:border disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-500 disabled:active:scale-100 sm:h-11 sm:gap-2 sm:text-xs"
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="sm:hidden">Agregado</span>
                <span className="hidden sm:inline">Agregado al pedido</span>
              </>
            ) : effectiveSize ? (
              <>
                <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="sm:hidden">Agregar</span>
                <span className="hidden sm:inline">Agregar al pedido</span>
              </>
            ) : colorHasStock ? (
              <>
                <span className="sm:hidden">Elegí talle</span>
                <span className="hidden sm:inline">Elegí un talle</span>
              </>
            ) : (
              "Sin stock"
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            title={copiedLink ? "Enlace copiado" : "Copiar enlace"}
            aria-label={
              copiedLink
                ? "Enlace copiado al portapapeles"
                : `Copiar enlace de ${producto.nombre}`
            }
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-95 sm:h-11 sm:w-11 ${
              copiedLink
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-brand"
            }`}
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            ) : (
              <Link2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
