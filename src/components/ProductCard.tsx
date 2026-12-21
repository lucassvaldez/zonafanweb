"use client";

import { useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Ruler, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  CLUB_CREST_SRC,
  CLUB_SHORT_LABELS,
  COLOR_LABELS,
  TIPO_LABELS,
  formatPriceARS,
  getAvailableColorsForProduct,
  getProductImagesForColor,
  getVisibleSizesForType,
  hasAnyStockForColor,
  isVariantInStock,
} from "@/lib/stock";
import type {
  GarmentColor,
  ProductoRow,
  StockBaseRow,
  VisibleSize,
} from "@/types/database";

interface ProductCardProps {
  producto: ProductoRow;
  stockBase: readonly StockBaseRow[];
  onOpenSizeGuide?: (size: VisibleSize | null) => void;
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
      hasAnyStockForColor(stockBase, producto.tipo, color)
    );
    return firstWithStock ?? availableColors[0];
  }, [availableColors, producto.tipo, stockBase]);

  const [selectedColor, setSelectedColor] = useState<GarmentColor>(defaultColor);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const images = useMemo(
    () => getProductImagesForColor(producto, selectedColor),
    [producto, selectedColor]
  );
  const hasMultipleImages = images.length > 1;
  const safeImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const sizes = useMemo(
    () => getVisibleSizesForType(producto.tipo),
    [producto.tipo]
  );

  const [selectedSize, setSelectedSize] = useState<VisibleSize | null>(() => {
    return (
      sizes.find((size) =>
        isVariantInStock(stockBase, producto.tipo, defaultColor, size)
      ) ?? null
    );
  });

  const [justAdded, setJustAdded] = useState(false);

  const colorHasStock = hasAnyStockForColor(
    stockBase,
    producto.tipo,
    selectedColor
  );

  const effectiveSize = useMemo<VisibleSize | null>(() => {
    if (
      selectedSize &&
      isVariantInStock(stockBase, producto.tipo, selectedColor, selectedSize)
    ) {
      return selectedSize;
    }
    return null;
  }, [selectedColor, selectedSize, producto.tipo, stockBase]);

  const formattedPrice = formatPriceARS(producto.precio);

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
      !selectedSize ||
      !isVariantInStock(stockBase, producto.tipo, color, selectedSize)
    ) {
      const nextAvailable =
        sizes.find((size) =>
          isVariantInStock(stockBase, producto.tipo, color, size)
        ) ?? null;
      setSelectedSize(nextAvailable);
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

  return (
    <article className="group flex h-full flex-col rounded-[28px] border border-neutral-200/90 bg-white p-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition hover:shadow-[0_14px_38px_rgba(0,0,0,0.1)]">
      {/* Imagen (cambia según el color seleccionado) */}
      <Link
        href={`/producto/${producto.id}`}
        prefetch={true}
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-neutral-100"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[safeImageIndex] ?? producto.imagen_url}
          alt={`${producto.nombre} - ${COLOR_LABELS[selectedColor]}`}
          loading="lazy"
          className={`h-full w-full object-cover transition duration-500 ${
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
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-500 md:block md:group-hover:opacity-100"
          />
        )}

        {/* Pill oscura de club con escudo (arriba izquierda) */}
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-950/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={CLUB_CREST_SRC[producto.club]}
            alt={`Escudo de ${CLUB_SHORT_LABELS[producto.club]}`}
            className="h-3.5 w-3.5 shrink-0 object-contain"
          />
          {CLUB_SHORT_LABELS[producto.club]}
        </span>

        {/* Swatches circulares de color (arriba derecha, estilo referencia) */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full border border-black/5 bg-white/85 px-2 py-1.5 shadow-sm backdrop-blur-xs"
          role="group"
          aria-label="Elegir color"
        >
          {(["negro", "blanco"] as const).map((color) => {
            const hasColorOption = availableColors.includes(color);
            const active = hasColorOption && selectedColor === color;
            const available =
              hasColorOption &&
              hasAnyStockForColor(stockBase, producto.tipo, color);

            if (!hasColorOption) {
              return (
                <button
                  key={color}
                  type="button"
                  disabled
                  aria-disabled="true"
                  title={`No disponible en color ${COLOR_LABELS[color]}`}
                  aria-label={`Color ${COLOR_LABELS[color]} no disponible`}
                  className={`relative h-4 w-4 cursor-not-allowed rounded-full border opacity-35 ${
                    color === "negro"
                      ? "border-neutral-700 bg-neutral-950"
                      : "border-neutral-400 bg-white"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 h-[1.5px] w-5 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-red-500"
                  />
                </button>
              );
            }

            return (
              <button
                key={color}
                type="button"
                onClick={(event) => handleColorChange(event, color)}
                title={`Color ${COLOR_LABELS[color]}${!available ? " (sin stock)" : ""}`}
                aria-label={`Color ${COLOR_LABELS[color]}`}
                aria-pressed={active}
                className={`h-4 w-4 rounded-full border transition ${
                  color === "negro"
                    ? "border-neutral-700 bg-neutral-950"
                    : "border-neutral-300 bg-white"
                } ${
                  active
                    ? "ring-2 ring-brand ring-offset-1"
                    : "hover:scale-110"
                } ${!available ? "opacity-45" : ""}`}
              />
            );
          })}
        </div>

        {/* Controles multi-foto */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Foto anterior"
              className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Siguiente foto"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm transition hover:bg-white md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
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
            Sin stock ({COLOR_LABELS[selectedColor]})
          </span>
        )}
      </Link>

      {/* Cuerpo estilo card de referencia */}
      <div className="mt-4 flex flex-1 flex-col px-0.5">
        {/* Título + Precio */}
        <div className="flex items-baseline justify-between gap-2">
          <Link
            href={`/producto/${producto.id}`}
            prefetch={false}
            className="line-clamp-1 text-[15px] font-bold tracking-tight text-neutral-950 transition hover:text-brand"
          >
            {producto.nombre}
          </Link>
          <span className="shrink-0 text-[15px] font-bold tracking-tight text-neutral-950">
            {formattedPrice ?? "A pedido"}
          </span>
        </div>

        {/* Subtítulo tipo de prenda */}
        <p className="mt-0.5 text-xs text-neutral-500">
          {TIPO_LABELS[producto.tipo]} · {COLOR_LABELS[selectedColor]}
        </p>

        {/* Encabezado talle + Guía de talles */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-neutral-900">
            Elegir talle
          </span>
          {onOpenSizeGuide && (
            <button
              type="button"
              onClick={() => onOpenSizeGuide(effectiveSize)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 underline underline-offset-2 transition hover:text-brand"
            >
              <Ruler className="h-3 w-3" />
              Guía de talles
            </button>
          )}
        </div>

        {/* Selector de talle (cajas redondeadas estilo referencia) */}
        <div className="mt-2.5 grid grid-cols-5 gap-1.5">
          {sizes.map((size) => {
            const inStock = isVariantInStock(
              stockBase,
              producto.tipo,
              selectedColor,
              size
            );
            const active = effectiveSize === size && inStock;

            return (
              <button
                key={size}
                type="button"
                disabled={!inStock}
                onClick={() => setSelectedSize(size)}
                className={`h-9 rounded-xl text-xs font-semibold transition ${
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

        {/* Botón CTA */}
        <button
          type="button"
          onClick={handleAddToOrder}
          disabled={!effectiveSize}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-xs font-semibold text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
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
          ) : (
            "Sin stock en este color"
          )}
        </button>
      </div>
    </article>
  );
}
