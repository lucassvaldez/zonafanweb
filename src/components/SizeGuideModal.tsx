"use client";

import { useEffect } from "react";
import { X, Ruler } from "lucide-react";
import { SIZE_CHART_ROWS } from "@/lib/stock";
import type { VisibleSize } from "@/types/database";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  highlightSize?: VisibleSize | null;
}

export function SizeGuideModal({
  open,
  onClose,
  highlightSize = null,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Encabezado */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-900">
              <Ruler className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="size-guide-title"
                className="text-lg font-semibold tracking-tight text-neutral-950"
              >
                Guía de Talles
              </h2>
              <p className="text-xs text-neutral-500">
                Medidas expresadas en centímetros (cm)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de talles"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contenido 2 columnas */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Columna 1: Esquema visual */}
          <div className="flex flex-col rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <h3 className="mb-2 text-center text-xs font-semibold tracking-wider text-neutral-700 uppercase">
              Cómo medir tu prenda
            </h3>

            <div className="flex flex-1 items-center justify-center py-2">
              <svg
                viewBox="0 0 280 290"
                className="h-auto w-full max-w-[230px]"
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
                  strokeWidth="2"
                  strokeDasharray="5 3"
                />
                {/* Flecha izquierda A */}
                <polyline
                  points="86,106 77,112 86,118"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Flecha derecha A */}
                <polyline
                  points="194,106 203,112 194,118"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Etiqueta A */}
                <circle cx="140" cy="112" r="13" fill="#2da6d4" />
                <text
                  x="140"
                  y="116.5"
                  textAnchor="middle"
                  fontSize="12"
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
                  strokeWidth="2"
                  strokeDasharray="5 3"
                />
                {/* Flecha superior B */}
                <polyline
                  points="102,52 108,43 114,52"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Flecha inferior B */}
                <polyline
                  points="102,248 108,257 114,248"
                  fill="none"
                  stroke="#2da6d4"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Etiqueta B */}
                <circle cx="108" cy="176" r="13" fill="#2da6d4" />
                <text
                  x="108"
                  y="180.5"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  B
                </text>
              </svg>
            </div>

            <div className="mt-2 space-y-2 border-t border-neutral-200 pt-3 text-xs text-neutral-600">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                  A
                </span>
                <p>
                  <strong className="text-neutral-950">Ancho:</strong> de axila
                  a axila, con la prenda extendida sobre una superficie plana.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                  B
                </span>
                <p>
                  <strong className="text-neutral-950">Alto:</strong> desde el
                  cuello hasta la base inferior de la prenda.
                </p>
              </div>
            </div>
          </div>

          {/* Columna 2: Tabla de medidas */}
          <div className="flex flex-col justify-between gap-4">
            <div className="overflow-hidden rounded-2xl border border-neutral-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 text-[11px] font-semibold tracking-wider text-neutral-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Talle</th>
                    <th className="px-4 py-3 text-center">Ancho (A)</th>
                    <th className="px-4 py-3 text-center">Alto (B)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {SIZE_CHART_ROWS.map((row) => {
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
                        <td className="px-4 py-3 font-semibold">{row.talle}</td>
                        <td className="px-4 py-3 text-center font-medium">
                          {row.ancho} cm
                        </td>
                        <td className="px-4 py-3 text-center font-medium">
                          {row.alto} cm
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
              <p className="font-semibold text-neutral-950">
                Tip para elegir tu talle
              </p>
              <p className="mt-1">
                Medí una remera o musculosa tuya que te quede cómoda apoyada en
                una mesa y comparala con la tabla. Las medidas pueden variar
                ±1 a 2 cm por confección.
              </p>
            </div>

            <p className="text-[11px] text-neutral-500">
              ¿Dudás entre dos talles? Escribinos por WhatsApp y te ayudamos a
              elegir antes de confirmar tu pedido.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 h-11 w-full rounded-full bg-neutral-950 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
