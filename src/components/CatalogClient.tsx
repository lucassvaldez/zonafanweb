"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { HeroBanner } from "@/components/HeroBanner";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { CLUB_CREST_SRC, normalizeCustomSizes } from "@/lib/stock";
import type { Club, GarmentType, ProductoRow, StockBaseRow } from "@/types/database";

type ClubFilter = "todos" | Club;
type TipoFilter = "todos" | GarmentType | "camiseta";

interface CatalogClientProps {
  productos: readonly ProductoRow[];
  stockBase: readonly StockBaseRow[];
  initialClub?: ClubFilter;
  initialTipo?: TipoFilter;
  isDemoMode: boolean;
  errorMessage: string | null;
}

const CLUB_TABS: readonly {
  value: ClubFilter;
  label: string;
}[] = [
  { value: "todos", label: "Todos" },
  { value: "river", label: "River" },
  { value: "boca", label: "Boca" },
  { value: "argentina", label: "Argentina" },
];

const TIPO_TABS: readonly { value: TipoFilter; label: string }[] = [
  { value: "todos", label: "Todas" },
  { value: "remera", label: "Remera oversize" },
  { value: "musculosa", label: "Musculosa" },
  { value: "camiseta", label: "Camiseta" },
];

const ITEMS_PER_PAGE_DESKTOP = 12;
const ITEMS_PER_PAGE_MOBILE = 8;

const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

function subscribeIsDesktop(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia(DESKTOP_MEDIA_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getIsDesktopSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function getIsDesktopServerSnapshot() {
  return true;
}

function getPageNumbers(
  current: number,
  total: number
): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function CatalogClient({
  productos,
  stockBase,
  initialClub = "todos",
  initialTipo = "todos",
  isDemoMode,
  errorMessage,
}: CatalogClientProps) {
  const [club, setClub] = useState<ClubFilter>(initialClub);
  const [tipo, setTipo] = useState<TipoFilter>(initialTipo);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sizeGuideState, setSizeGuideState] = useState<{
    open: boolean;
    size: string | null;
    producto: ProductoRow | null;
  }>({ open: false, size: null, producto: null });

  const isDesktop = useSyncExternalStore(
    subscribeIsDesktop,
    getIsDesktopSnapshot,
    getIsDesktopServerSnapshot
  );

  const filteredProducts = useMemo(() => {
    const query = appliedSearch.trim().toLowerCase();
    return productos.filter((producto) => {
      if (club !== "todos" && producto.club !== club) return false;
      if (tipo === "camiseta") {
        if (!producto.es_camiseta_jugador) return false;
      } else if (tipo !== "todos") {
        if (producto.es_camiseta_jugador || producto.tipo !== tipo) return false;
      }
      if (query && !producto.nombre.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [productos, club, tipo, appliedSearch]);

  const pageSize = isDesktop ? ITEMS_PER_PAGE_DESKTOP : ITEMS_PER_PAGE_MOBILE;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredProducts.length);
  const paginatedProducts = useMemo(
    () => filteredProducts.slice(startIndex, endIndex),
    [filteredProducts, startIndex, endIndex]
  );
  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const hasActiveFilters =
    club !== "todos" || tipo !== "todos" || appliedSearch.trim().length > 0;

  function handleClubChange(nextClub: ClubFilter) {
    setClub(nextClub);
    setCurrentPage(1);
  }

  function handleTipoChange(nextTipo: TipoFilter) {
    setTipo(nextTipo);
    setCurrentPage(1);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedSearch(searchInput.trim());
    setCurrentPage(1);
  }

  function handleClearSearch() {
    setSearchInput("");
    setAppliedSearch("");
    setCurrentPage(1);
  }

  function goToPage(page: number) {
    const next = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(next);
    const catalogEl = document.getElementById("catalogo");
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      {/* Banner discreto si aún no hay .env.local */}
      {isDemoMode && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <p className="flex items-center gap-2 font-medium">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            Vista previa local con datos de muestra. Configurá{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">
              .env.local
            </code>{" "}
            con tu proyecto de Supabase para activar el catálogo y stock reales.
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Error al cargar el catálogo: {errorMessage}
        </div>
      )}

      {/* Banner principal */}
      <HeroBanner
        onSelectClub={(selectedClub) => {
          handleClubChange(selectedClub);
        }}
      />

      {/* Encabezado del catálogo */}
      <section
        id="catalogo"
        className="mb-5 flex flex-wrap items-end justify-between gap-3 scroll-mt-24"
      >
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Catálogo
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Elegí color y talle disponible y enviá tu pedido por WhatsApp.
          </p>
        </div>

        <p className="text-xs font-medium text-neutral-500">
          {filteredProducts.length}{" "}
          {filteredProducts.length === 1 ? "modelo" : "modelos"}
        </p>
      </section>

      {/* Barra de filtros estilo editorial referencia */}
      <section
        aria-label="Filtros del catálogo"
        className="mb-6 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-3 sm:mb-8 sm:rounded-3xl sm:p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Buscador manual (solo Enter o botón de lupa) */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="relative flex w-full items-center lg:max-w-xs"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar modelo..."
            aria-label="Buscar modelo"
            className="h-10 w-full rounded-full bg-neutral-100 pr-20 pl-4 text-sm text-neutral-950 placeholder:text-neutral-400 focus:bg-neutral-50 focus:ring-2 focus:ring-brand focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {(searchInput || appliedSearch) && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-200 hover:text-neutral-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Buscar"
            title="Buscar"
            className="absolute top-1/2 right-1 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-neutral-950 text-white transition hover:bg-brand active:scale-95"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Filtros mobile: 2 desplegables compactos 50/50% */}
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          <div className="relative">
            <select
              value={club}
              onChange={(event) =>
                handleClubChange(event.target.value as ClubFilter)
              }
              aria-label="Filtrar por club"
              className={`h-10 w-full appearance-none rounded-full border pr-8 pl-3.5 text-xs font-semibold transition focus:ring-2 focus:ring-brand focus:outline-none ${
                club !== "todos"
                  ? "border-brand bg-brand/5 text-neutral-950"
                  : "border-neutral-200 bg-white text-neutral-800"
              }`}
            >
              <option value="todos">Club: Todos</option>
              <option value="river">River Plate</option>
              <option value="boca">Boca Juniors</option>
              <option value="argentina">Argentina</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          </div>

          <div className="relative">
            <select
              value={tipo}
              onChange={(event) =>
                handleTipoChange(event.target.value as TipoFilter)
              }
              aria-label="Filtrar por tipo de prenda"
              className={`h-10 w-full appearance-none rounded-full border pr-8 pl-3.5 text-xs font-semibold transition focus:ring-2 focus:ring-brand focus:outline-none ${
                tipo !== "todos"
                  ? "border-brand bg-brand/5 text-neutral-950"
                  : "border-neutral-200 bg-white text-neutral-800"
              }`}
            >
              <option value="todos">Prenda: Todas</option>
              <option value="remera">Remera oversize</option>
              <option value="musculosa">Musculosa</option>
              <option value="camiseta">Camiseta</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          </div>
        </div>

        {/* Filtros desktop: pills con escudo */}
        <div className="hidden flex-wrap items-center gap-2.5 sm:flex lg:justify-end">
          {/* Filtro Club */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filtrar por club"
          >
            {CLUB_TABS.map((tab) => {
              const active = club === tab.value;
              const crestSrc =
                tab.value !== "todos" ? CLUB_CREST_SRC[tab.value] : null;

              if (crestSrc) {
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() =>
                      handleClubChange(club === tab.value ? "todos" : tab.value)
                    }
                    className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? "border-brand bg-neutral-950 text-white ring-2 ring-brand/35"
                        : "border-neutral-800/80 bg-neutral-900/80 text-neutral-300 opacity-85 hover:border-brand hover:text-white hover:opacity-100"
                    }`}
                    aria-pressed={active}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={crestSrc}
                      alt={`Escudo de ${tab.label}`}
                      className="h-4 w-4 shrink-0 object-contain"
                    />
                    {tab.label}
                  </button>
                );
              }

              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleClubChange(tab.value)}
                  className={`inline-flex h-9 items-center justify-center rounded-full border px-4 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-neutral-950"
                  }`}
                  aria-pressed={active}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="h-5 w-px bg-neutral-200" aria-hidden="true" />

          {/* Filtro Tipo */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filtrar por tipo de prenda"
          >
            {TIPO_TABS.map((tab) => {
              const active = tipo === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() =>
                    handleTipoChange(
                      tab.value !== "todos" && tipo === tab.value
                        ? "todos"
                        : tab.value
                    )
                  }
                  className={`inline-flex h-9 items-center justify-center rounded-full border px-4 text-xs font-medium transition active:scale-95 ${
                    active
                      ? "border-neutral-950 bg-neutral-950 text-white shadow-xs"
                      : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-brand hover:text-neutral-950"
                  }`}
                  aria-pressed={active}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grilla de productos */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-16 text-center">
          <p className="text-base font-semibold text-neutral-950">
            No encontramos modelos con esos filtros
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Probá combinando otro club o tipo de prenda.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setClub("todos");
                setTipo("todos");
                setSearchInput("");
                setAppliedSearch("");
                setCurrentPage(1);
              }}
              className="mt-5 rounded-full bg-neutral-950 px-6 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              Ver todo el catálogo
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
            {paginatedProducts.map((producto, index) => (
              <RevealOnScroll
                key={`${safePage}-${producto.id}`}
                delayMs={(index % (isDesktop ? 4 : 2)) * 65}
                className="h-full"
              >
                <ProductCard
                  producto={producto}
                  stockBase={stockBase}
                  onOpenSizeGuide={(size, prod) =>
                    setSizeGuideState({ open: true, size, producto: prod ?? null })
                  }
                />
              </RevealOnScroll>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Paginación del catálogo"
              className="mt-8 flex flex-col items-center justify-between gap-3 sm:mt-10 sm:flex-row"
            >
              <p className="text-xs font-medium text-neutral-500">
                Mostrando {startIndex + 1}–{endIndex} de{" "}
                {filteredProducts.length} modelos
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Página anterior"
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition hover:border-brand hover:text-brand active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-200 disabled:hover:text-neutral-800 disabled:active:scale-100"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                {pageNumbers.map((entry, idx) =>
                  entry === "ellipsis" ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-1.5 text-xs text-neutral-400"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => goToPage(entry)}
                      aria-label={`Ir a la página ${entry}`}
                      aria-current={entry === safePage ? "page" : undefined}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                        entry === safePage
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-200 bg-white text-neutral-700 hover:border-brand hover:text-brand"
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  aria-label="Página siguiente"
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition hover:border-brand hover:text-brand active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-200 disabled:hover:text-neutral-800 disabled:active:scale-100"
                >
                  <span className="hidden sm:inline">Siguiente</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}

      <SizeGuideModal
        open={sizeGuideState.open}
        onClose={() => setSizeGuideState((prev) => ({ ...prev, open: false }))}
        highlightSize={sizeGuideState.size}
        customSizes={
          sizeGuideState.producto?.es_camiseta_jugador
            ? normalizeCustomSizes(sizeGuideState.producto.talles_personalizados)
            : null
        }
        subtitle={
          sizeGuideState.producto?.es_camiseta_jugador
            ? `${sizeGuideState.producto.nombre} · Medidas reales (cm)`
            : null
        }
      />
    </div>
  );
}
