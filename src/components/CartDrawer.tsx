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
import { COLOR_LABELS, TIPO_LABELS, isVariantInStock } from "@/lib/stock";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import type { ProductoRow, StockBaseRow } from "@/types/database";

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
      let activeProductIds = new Set<string>();

      if (!isSupabaseConfigured()) {
        stockRows = DEMO_STOCK_BASE;
        activeProductIds = new Set(
          DEMO_PRODUCTOS.filter((p) => p.activo).map((p) => p.id)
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
            .select("id, activo")
            .in("id", productIds),
        ]);

        if (stockRes.error || productosRes.error) {
          setErrorMessage(
            "No pudimos verificar el stock actualizado. Intentá nuevamente en unos segundos."
          );
          return;
        }

        stockRows = (stockRes.data ?? []) as StockBaseRow[];
        activeProductIds = new Set(
          ((productosRes.data ?? []) as Pick<ProductoRow, "id" | "activo">[])
            .filter((p) => p.activo)
            .map((p) => p.id)
        );
      }

      const unavailableKeys: string[] = [];
      for (const item of items) {
        const productIsActive = activeProductIds.has(item.productoId);
        const variantAvailable = isVariantInStock(
          stockRows,
          item.tipo,
          item.color,
          item.talleVisible
        );
        if (!productIsActive || !variantAvailable) {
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

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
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
            <ShoppingBag className="h-5 w-5 text-neutral-950" />
            <h2 className="text-base font-semibold tracking-tight text-neutral-950">
              Tu pedido
            </h2>
            {totalItems > 0 && (
              <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">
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
                className="mt-6 rounded-full bg-neutral-950 px-6 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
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
                return (
                  <div
                    key={item.key}
                    className={`flex gap-3.5 rounded-2xl border p-3 transition ${
                      isInvalid
                        ? "border-red-300 bg-red-50/50"
                        : "border-neutral-200 bg-white"
                    }`}
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imagenUrl}
                        alt={item.nombre}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-neutral-950">
                            {item.nombre}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Eliminar ${item.nombre}`}
                            className="rounded-full p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="mt-0.5 text-xs text-neutral-500">
                          {TIPO_LABELS[item.tipo]} · Color {COLOR_LABELS[item.color]}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-800">
                            Talle {item.talleVisible}
                          </span>

                          {isInvalid && (
                            <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                              Sin stock actual
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.cantidad - 1)
                            }
                            aria-label="Restar unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-200"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-semibold text-neutral-950">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.key, item.cantidad + 1)
                            }
                            aria-label="Sumar unidad"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-200"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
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
