"use client";

import { useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  CLUB_SHORT_LABELS,
  COLOR_LABELS,
  TIPO_LABELS,
  formatPriceARS,
  getAvailableColorsForProduct,
  getProductImages,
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
}

export function ProductCard({ producto, stockBase }: ProductCardProps) {
  const { addItem, openCart } = useCart();

  const images = useMemo(() => getProductImages(producto), [producto]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const hasMultipleImages = images.length > 1;
  const safeImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const availableColors = useMemo(
    () => getAvailableColorsForProduct(producto.color),
    [producto.color]
  );

  const defaultColor = useMemo<GarmentColor>(() => {
    const firstWithStock = availableColors.find((color) =>
      hasAnyStockForColor(stockBase, producto.tipo, color)
    );
    return firstWithStock ?? availableColors[0];
  }, [availableColors, producto.tipo, stockBase]);

  const [selectedColor, setSelectedColor] = useState<GarmentColor>(defaultColor);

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

  function handleColorChange(color: GarmentColor) {
    setSelectedColor(color);
    if (
      selectedSize &&
      !isVariantInStock(stockBase, producto.tipo, color, selectedSize)
    ) {
      const nextAvailable =
        sizes.find((size) =>
          isVariantInStock(stockBase, producto.tipo, color, size)
        ) ?? null;
      setSelectedSize(nextAvailable);
    } else if (!selectedSize) {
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
    <article className="group flex h-full flex-col">
      {/* Galería (1 o varias imágenes: ej. frente / espalda) */}
      <Link
        href={`/producto/${producto.id}`}
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-neutral-100"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[safeImageIndex] ?? producto.imagen_url}
          alt={producto.nombre}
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

        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm backdrop-blur-xs">
          {CLUB_SHORT_LABELS[producto.club]}
        </span>

        {hasMultipleImages && (
          <span className="absolute top-3 right-3 rounded-full bg-neutral-950/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
            {safeImageIndex + 1}/{images.length}
          </span>
        )}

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

      {/* Info */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/producto/${producto.id}`}
            className="text-sm font-semibold leading-snug text-neutral-950 transition hover:underline"
          >
            {producto.nombre}
          </Link>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span>{TIPO_LABELS[producto.tipo]}</span>
          <span className="font-semibold text-neutral-900">
            {formattedPrice ?? "A pedido"}
          </span>
        </div>

        {/* Selector Color */}
        <div className="mt-3 flex items-center gap-1.5">
          {availableColors.map((color) => {
            const active = selectedColor === color;
            const available = hasAnyStockForColor(stockBase, producto.tipo, color);
            return (
              <button
                key={color}
                type="button"
                onClick={() => handleColorChange(color)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition ${
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
                } ${!available ? "opacity-55" : ""}`}
                aria-pressed={active}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full border ${
                    color === "negro"
                      ? "border-neutral-500 bg-neutral-900"
                      : "border-neutral-300 bg-white"
                  }`}
                />
                {COLOR_LABELS[color]}
              </button>
            );
          })}
        </div>

        {/* Selector Talle */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                className={`h-8 min-w-[38px] rounded-full border px-2 text-xs font-medium transition ${
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : inStock
                      ? "border-neutral-200 bg-white text-neutral-900 hover:border-neutral-400"
                      : "cursor-not-allowed border-neutral-100 bg-neutral-50 text-neutral-300 line-through"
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
          className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 text-xs font-medium text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Agregado
            </>
          ) : effectiveSize ? (
            <>
              <ShoppingBag className="h-3.5 w-3.5" />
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
