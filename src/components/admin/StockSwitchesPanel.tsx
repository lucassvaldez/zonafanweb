"use client";

import { useState } from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { COLOR_LABELS, COLOR_ORDER, REAL_SIZE_ORDER } from "@/lib/stock";
import type { GarmentColor, GarmentType, StockBaseRow } from "@/types/database";

interface StockSwitchesPanelProps {
  initialStock: StockBaseRow[];
  onStockChange: (next: StockBaseRow[]) => void;
}

function sortRows(rows: StockBaseRow[]): StockBaseRow[] {
  return [...rows].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === "remera" ? -1 : 1;
    if (a.color !== b.color) return COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
    return REAL_SIZE_ORDER[a.talle_real] - REAL_SIZE_ORDER[b.talle_real];
  });
}

export function StockSwitchesPanel({
  initialStock,
  onStockChange,
}: StockSwitchesPanelProps) {
  const [rows, setRows] = useState<StockBaseRow[]>(() => sortRows(initialStock));
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function toggleRow(row: StockBaseRow) {
    if (pendingIds[row.id]) return;

    const nextDisponible = !row.disponible;
    const prevRows = rows;
    const optimistic = rows.map((item) =>
      item.id === row.id ? { ...item, disponible: nextDisponible } : item
    );

    setRows(optimistic);
    onStockChange(optimistic);
    setPendingIds((prev) => ({ ...prev, [row.id]: true }));
    setToast(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("stock_base")
        .update({ disponible: nextDisponible })
        .eq("id", row.id);

      if (error) {
        setRows(prevRows);
        onStockChange(prevRows);
        setToast({
          type: "error",
          text: `No se pudo actualizar ${row.tipo} ${row.color} ${row.talle_real}: ${error.message}`,
        });
        return;
      }

      setToast({
        type: "success",
        text: `${row.tipo === "remera" ? "Remera" : "Musculosa"} ${row.color} ${row.talle_real}: ${
          nextDisponible ? "DISPONIBLE" : "SIN STOCK"
        }`,
      });
    } catch {
      setRows(prevRows);
      onStockChange(prevRows);
      setToast({
        type: "error",
        text: "Error de conexión al actualizar el stock base.",
      });
    } finally {
      setPendingIds((prev) => {
        const copy = { ...prev };
        delete copy[row.id];
        return copy;
      });
    }
  }

  const sections: {
    tipo: GarmentType;
    title: string;
    subtitle: string;
    colors: GarmentColor[];
  }[] = [
    {
      tipo: "remera",
      title: "Remeras Oversize / Camisetas",
      subtitle: "Talles S, M, L, XL y 2XL sobre prenda base (negro, blanco u otro color).",
      colors: ["negro", "blanco", "otro"],
    },
    {
      tipo: "musculosa",
      title: "Musculosas",
      subtitle:
        "Talles S, M, L, XL y 2XL sobre prenda base (negro, blanco u otro color).",
      colors: ["negro", "blanco", "otro"],
    },
  ];

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {sections.map((section) => (
        <section
          key={section.tipo}
          className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight text-neutral-950">
              {section.title}
            </h2>
            <p className="mt-1 text-xs text-neutral-500">{section.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {section.colors.map((color) => {
              const colorRows = rows.filter(
                (r) => r.tipo === section.tipo && r.color === color
              );

              return (
                <div
                  key={`${section.tipo}-${color}`}
                  className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        color === "negro"
                          ? "border-neutral-700 bg-neutral-950"
                          : color === "blanco"
                            ? "border-neutral-300 bg-white"
                            : "border-brand/50 bg-gradient-to-tr from-brand via-neutral-800 to-amber-400"
                      }`}
                    />
                    <h3 className="text-sm font-semibold text-neutral-950">
                      {color === "otro"
                        ? "Otro color (Camisetas)"
                        : `Color ${COLOR_LABELS[color]}`}
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {colorRows.length === 0 ? (
                      <p className="text-xs text-neutral-500">
                        Sin combinaciones cargadas en stock_base.
                      </p>
                    ) : (
                      colorRows.map((row) => {
                        const isPending = Boolean(pendingIds[row.id]);

                        return (
                          <div
                            key={row.id}
                            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-neutral-950">
                                Talle {row.talle_real}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                  row.disponible
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-neutral-200 text-neutral-600"
                                }`}
                              >
                                {row.disponible ? "Hay stock" : "Agotado"}
                              </span>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={row.disponible}
                              aria-label={`Disponibilidad ${row.tipo} ${row.color} ${row.talle_real}`}
                              disabled={isPending}
                              onClick={() => toggleRow(row)}
                              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:ring-2 focus:ring-neutral-950 focus:ring-offset-2 focus:outline-none disabled:opacity-60 ${
                                row.disponible ? "bg-neutral-950" : "bg-neutral-300"
                              }`}
                            >
                              <span
                                className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow transition-transform ${
                                  row.disponible ? "translate-x-6" : "translate-x-1"
                                }`}
                              >
                                {isPending && (
                                  <Loader2 className="h-3 w-3 animate-spin text-neutral-700" />
                                )}
                              </span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
