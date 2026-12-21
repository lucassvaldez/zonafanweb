"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { useCart } from "@/context/CartContext";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_PRODUCTOS, DEMO_STOCK_BASE } from "@/lib/demo-data";
import {
  CLUB_CREST_SRC,
  CLUB_SHORT_LABELS,
  TIPO_LABELS,
  formatPriceARS,
  getColorDisplayLabel,
  isVariantInStock,
  normalizeCustomSizes,
} from "@/lib/stock";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import type { ProductoRow, StockBaseRow, VisibleSize } from "@/types/database";

export function CartDrawer() {
  const {
    items,
    totalItems,
    isOpen,
    closeCart,
    removeItem,
    removeItemsByKeys,
    updateQuantity,
    clearCart,
  } = useCart();

  const [isValidating, setIsValidating] = useState(false);
  const [invalidKeys, setInvalidKeys] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeCart]);

  const activeInvalidKeys = useMemo(
    () => invalidKeys.filter((key) => items.some((item) => item.key === key)),
    [invalidKeys, items]
  );
  const visibleErrorMessage = items.length > 0 ? errorMessage : null;

  async function handleSendWhatsApp() {
    if (items.length === 0 || isValidating) return;

    setIsValidating(true);
    setErrorMessage(null);
    setInvalidKeys([]);

    try {
      let stockRows: StockBaseRow[] = [];
      let productMap = new Map<
        string,
        Pick<
          ProductoRow,
          "id" | "activo" | "es_camiseta_jugador" | "talles_personalizados"
        >
      >();

      if (!isSupabaseConfigured()) {
        stockRows = DEMO_STOCK_BASE;
        productMap = new Map(
          DEMO_PRODUCTOS.filter((p) => p.activo).map((p) => [p.id, p])
        );
      } else {
        const supabase = createClient();
        const productIds = Array.from(new Set(items.map((item) => item.productoId)));

        const [stockRes, productosRes] = await Promise.all([
          supabase
            .from("stock_base")
            .select("id, tipo, color, talle_real, disponible"),
          supabase
            .from("productos")
            .select("id, activo, es_camiseta_jugador, talles_personalizados")
            .in("id", productIds),
        ]);

        if (stockRes.error || productosRes.error) {
          setErrorMessage(
            "No pudimos verificar el stock actualizado. Intentá nuevamente en unos segundos."
          );
          return;
        }

        stockRows = (stockRes.data ?? []) as StockBaseRow[];
        productMap = new Map(
          (
            (productosRes.data ?? []) as Pick<
              ProductoRow,
              "id" | "activo" | "es_camiseta_jugador" | "talles_personalizados"
            >[]
          )
            .filter((p) => p.activo)
            .map((p) => [p.id, p])
        );
      }

      const unavailableKeys: string[] = [];
      for (const item of items) {
        const prod = productMap.get(item.productoId);
        if (!prod || !prod.activo) {
          unavailableKeys.push(item.key);
          continue;
        }
        const variantAvailable = prod.es_camiseta_jugador
          ? normalizeCustomSizes(prod.talles_personalizados).some(
              (s) => s.talle === item.talleVisible
            )
          : isVariantInStock(
              stockRows,
              item.tipo,
              item.color,
              item.talleVisible as VisibleSize
            );
        if (!variantAvailable) {
          unavailableKeys.push(item.key);
        }
      }

      if (unavailableKeys.length > 0) {
        setInvalidKeys(unavailableKeys);
        setErrorMessage(
          unavailableKeys.length === 1
            ? "Un modelo de tu pedido ya no tiene stock disponible en ese color/talle. Quitalo para continuar."
            : `${unavailableKeys.length} ítems de tu pedido ya no tienen stock disponible. Quitalos para continuar.`
        );
        return;
      }

      const url = buildWhatsAppOrderUrl(items);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setErrorMessage(
        "Ocurrió un error al validar el stock actual. Revisá tu conexión e intentá de nuevo."
      );
    } finally {
      setIsValidating(false);
    }
  }

  if (!isOpen) return null;

  const invalidKeySet = new Set(activeInvalidKeys);

  const hasAnyPricedItem = items.some(
    (item) => item.precio !== null && item.precio !== undefined
  );
  const allItemsPriced =
    items.length > 0 &&
    items.every((item) => item.precio !== null && item.precio !== undefined);
  const estimatedTotal = hasAnyPricedItem
    ? items.reduce((acc, item) => acc + (item.precio ?? 0) * item.cantidad, 0)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Tu pedido"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
              <ShoppingBag className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-base font-bold tracking-tight text-neutral-950">
              Tu pedido
            </h2>
            {totalItems > 0 && (
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                {totalItems} {totalItems === 1 ? "ítem" : "ítems"}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label="Cerrar pedido"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista de ítems */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
                <ShoppingBag className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm font-semibold text-neutral-950">
                Tu pedido está vacío
              </p>
              <p className="mt-1 max-w-xs text-xs text-neutral-500">
                Elegí tus remeras oversize o musculosas favoritas y agregalas
                para enviarlas por WhatsApp.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-6 rounded-full bg-neutral-950 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-brand"
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleErrorMessage && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div className="flex-1">
                      <p className="font-medium">{visibleErrorMessage}</p>
                      {activeInvalidKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            removeItemsByKeys(activeInvalidKeys);
                            setInvalidKeys([]);
                            setErrorMessage(null);
                          }}
                          className="mt-2 font-semibold text-red-700 underline underline-offset-2 hover:text-red-900"
                        >
                          Quitar ítems sin stock
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {items.map((item) => {
                const isInvalid = invalidKeySet.has(item.key);
                const subtotal =
                  item.precio !== null && item.precio !== undefined
                    ? formatPriceARS(item.precio * item.cantidad)
                    : null;
                const hasItemDiscount =
                  item.precioOriginal !== null &&
                  item.precioOriginal !== undefined &&
                  item.precio !== null &&
                  item.precio !== undefined &&
                  item.precioOriginal > item.precio;
                const originalSubtotal =
                  hasItemDiscount && item.precioOriginal !== undefined && item.precioOriginal !== null
                    ? formatPriceARS(item.precioOriginal * item.cantidad)
                    : null;

                return (
                  <div
                    key={item.key}
                    className={`flex items-stretch gap-3.5 rounded-2xl border p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] transition ${
                      isInvalid
                        ? "border-red-300 bg-red-50/60"
                        : "border-neutral-200/90 bg-white"
                    }`}
                  >
                    {/* Miniatura 4:5 con badge del escudo */}
                    <div
                      onContextMenu={(event) => event.preventDefault()}
                      onDragStart={(event) => event.preventDefault()}
                      className="protected-media relative aspect-[4/5] w-[92px] shrink-0 self-center overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-100 select-none"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imagenUrl}
                        alt={item.nombre}
                        draggable={false}
                        className="protected-media pointer-events-none h-full w-full object-cover select-none"
                      />
                      <span
                        title={CLUB_SHORT_LABELS[item.club]}
                        className="absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-neutral-950/85 p-1 backdrop-blur-xs"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={CLUB_CREST_SRC[item.club]}
                          alt={`Escudo de ${CLUB_SHORT_LABELS[item.club]}`}
                          className="h-full w-full object-contain"
                        />
                      </span>
                    </div>

                    {/* Columna de info con jerarquía en 3 niveles */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      {/* Nivel 1: Título + Tipo + Eliminar */}
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-[15px] leading-snug font-bold tracking-tight text-neutral-950">
                              {item.nombre}
                            </h3>
                            <p className="mt-0.5 text-[11px] font-medium text-neutral-500">
                              {item.esCamisetaJugador
                                ? "Camiseta versión jugador"
                                : TIPO_LABELS[item.tipo]}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Eliminar ${item.nombre}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Nivel 2: Pills de talle, color y alerta */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                            Talle {item.talleVisible}
                          </span>

                          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                            <span
                              className={`h-2.5 w-2.5 rounded-full border ${
                                item.color === "negro"
                                  ? "border-neutral-700 bg-neutral-950"
                                  : item.color === "blanco"
                                    ? "border-neutral-300 bg-white"
                                    : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
                              }`}
                            />
                            {getColorDisplayLabel(item.color, item.colorLabel)}
                          </span>

                          {isInvalid && (
                            <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                              Sin stock actual
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Nivel 3: Stepper cantidad + Subtotal */}
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
                        <div className="inline-flex h-8 items-center rounded-full border border-neutral-200 bg-neutral-50 p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.cantidad - 1)
                            }
                            aria-label="Restar unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-700 transition hover:bg-white hover:text-brand"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-bold text-neutral-950">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.cantidad + 1)
                            }
                            aria-label="Sumar unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-700 transition hover:bg-white hover:text-brand"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex flex-col items-end">
                          {originalSubtotal && (
                            <span className="text-[11px] font-medium text-neutral-400 line-through">
                              {originalSubtotal}
                            </span>
                          )}
                          <span
                            className={
                              subtotal
                                ? "text-sm font-bold tracking-tight text-neutral-950"
                                : "text-xs font-semibold text-brand"
                            }
                          >
                            {subtotal ?? "A pedido"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer del Drawer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-neutral-200 bg-white px-6 py-5">
            {estimatedTotal !== null && (
              <div className="flex items-baseline justify-between rounded-2xl border border-neutral-200/80 bg-neutral-50 px-4 py-3">
                <span className="text-xs font-medium text-neutral-600">
                  {allItemsPriced ? "Total estimado" : "Subtotal (ítems con precio)"}
                </span>
                <span className="text-lg font-extrabold tracking-tight text-neutral-950">
                  {formatPriceARS(estimatedTotal)}
                </span>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-neutral-500">
              Al tocar enviar, validamos el stock base actualizado en vivo y
              abrimos WhatsApp con tu pedido listo para confirmar.
            </p>

            <button
              type="button"
              onClick={handleSendWhatsApp}
              disabled={isValidating}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isValidating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validando stock actual...
                </>
              ) : (
                <>
                  <WhatsAppIcon className="h-4 w-4" />
                  Enviar pedido por WhatsApp
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                clearCart();
                setInvalidKeys([]);
                setErrorMessage(null);
              }}
              className="h-10 w-full rounded-full border border-neutral-200 text-xs font-medium text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
            >
              Vaciar carrito
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
