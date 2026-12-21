"use client";

import { useEffect } from "react";
import { X, Ruler } from "lucide-react";
import { SIZE_CHART_ROWS } from "@/lib/stock";
import type { CustomProductSize } from "@/types/database";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  highlightSize?: string | null;
  customSizes?: readonly CustomProductSize[] | null;
  subtitle?: string | null;
}

export function SizeGuideModal({
  open,
  onClose,
  highlightSize = null,
  customSizes = null,
  subtitle = null,
}: SizeGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-4 shadow-2xl sm:p-6 md:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Encabezado compacto */}
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand sm:h-10 sm:w-10">
              <Ruler className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div>
              <h2
                id="size-guide-title"
                className="text-base font-bold tracking-tight text-neutral-950 sm:text-lg"
              >
                Guía de Talles
              </h2>
              <p className="text-[11px] text-neutral-500 sm:text-xs">
                {subtitle ?? "Medidas en centímetros (cm)"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de talles"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contenido: compacto horizontal en mobile, 2 columnas en desktop */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-5">
          {/* Columna 1: Esquema visual + leyenda */}
          <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-3 md:flex-col md:items-stretch md:gap-3 md:p-4">
            <h3 className="hidden text-center text-[11px] font-semibold tracking-wider text-neutral-700 uppercase md:block">
              Cómo medir tu prenda
            </h3>

            <div className="w-[112px] shrink-0 md:mx-auto md:w-full md:max-w-[215px]">
              <svg
                viewBox="0 0 280 290"
                className="h-auto w-full"
                role="img"
                aria-label="Esquema de medición: A ancho de axila a axila, B alto del cuello a la base"
              >
                {/* Silueta de remera oversize */}
                <path
                  d="M92 38 L42 64 L16 124 L56 142 L74 102 L74 260 L206 260 L206 102 L224 142 L264 124 L238 64 L188 38 Q140 66 92 38 Z"
                  fill="#FFFFFF"
                  stroke="#D4D4D8"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* Cuello */}
                <path
                  d="M92 38 Q140 66 188 38 Q174 28 140 28 Q106 28 92 38 Z"
                  fill="#F4F4F5"
                  stroke="#D4D4D8"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M100 41 Q140 60 180 41"
                  fill="none"
                  stroke="#E4E4E7"
                  strokeWidth="1.5"
                />
                {/* Ruedo sutil */}
                <line
                  x1="74"
                  y1="250"
                  x2="206"
                  y2="250"
                  stroke="#E4E4E7"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Marcas guía A (Ancho - Axila a axila) */}
                <line
                  x1="78"
                  y1="112"
                  x2="202"
                  y2="112"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                />
                <polyline
                  points="86,106 77,112 86,118"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points="194,106 203,112 194,118"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="140" cy="112" r="14" fill="#2da6d4" />
                <text
                  x="140"
                  y="116.5"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  A
                </text>

                {/* Marcas guía B (Alto - Cuello a base) */}
                <line
                  x1="108"
                  y1="44"
                  x2="108"
                  y2="256"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeDasharray="5 3"
                />
                <polyline
                  points="102,52 108,43 114,52"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points="102,248 108,257 114,248"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="108" cy="176" r="14" fill="#2da6d4" />
                <text
                  x="108"
                  y="180.5"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  B
                </text>
              </svg>
            </div>

            <div className="min-w-0 flex-1 space-y-2 text-[11px] leading-snug text-neutral-600 md:border-t md:border-neutral-200 md:pt-3 md:text-xs">
              <p className="font-semibold tracking-wider text-neutral-700 uppercase md:hidden">
                Cómo medir
              </p>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white md:h-5 md:w-5 md:text-[10px]">
                  A
                </span>
                <p>
                  <strong className="text-neutral-950">Ancho:</strong> de axila
                  a axila, prenda extendida en plano.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white md:h-5 md:w-5 md:text-[10px]">
                  B
                </span>
                <p>
                  <strong className="text-neutral-950">Alto:</strong> del cuello
                  hasta la base inferior.
                </p>
              </div>
            </div>
          </div>

          {/* Columna 2: Tabla de medidas + tip compacto */}
          <div className="flex flex-col justify-between gap-3">
            <div className="overflow-hidden rounded-2xl border border-neutral-200">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-[10px] font-semibold tracking-wider text-neutral-600 uppercase sm:text-[11px]">
                  <tr>
                    <th className="px-3 py-2 sm:px-4 sm:py-2.5">Talle</th>
                    <th className="px-3 py-2 text-center sm:px-4 sm:py-2.5">
                      Ancho (A)
                    </th>
                    <th className="px-3 py-2 text-center sm:px-4 sm:py-2.5">
                      Alto (B)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {(customSizes && customSizes.length > 0
                    ? customSizes
                    : SIZE_CHART_ROWS
                  ).map((row) => {
                    const isHighlighted = highlightSize === row.talle;
                    return (
                      <tr
                        key={row.talle}
                        className={
                          isHighlighted
                            ? "bg-brand text-white"
                            : "text-neutral-900"
                        }
                      >
                        <td className="px-3 py-2 font-semibold sm:px-4 sm:py-2.5">
                          {row.talle}
                        </td>
                        <td className="px-3 py-2 text-center font-medium sm:px-4 sm:py-2.5">
                          {row.ancho !== null ? `${row.ancho} cm` : "—"}
                        </td>
                        <td className="px-3 py-2 text-center font-medium sm:px-4 sm:py-2.5">
                          {row.alto !== null ? `${row.alto} cm` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3 text-[11px] leading-snug text-neutral-600">
              <strong className="text-neutral-950">Tip:</strong> medí una prenda
              tuya apoyada en una mesa y comparala (±1 a 2 cm por confección). Si
              dudás entre dos talles, escribinos por WhatsApp.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-10 w-full rounded-full bg-neutral-950 text-xs font-semibold text-white transition hover:bg-brand sm:mt-5 sm:h-11 sm:text-sm"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
