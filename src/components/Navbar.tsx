"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Menu, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { SizeGuideModal } from "@/components/SizeGuideModal";

export function Navbar() {
  const { totalItems, openCart, isHydrated } = useCart();
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Izquierda: Links desktop / botón menú mobile */}
          <div className="flex flex-1 items-center gap-6">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Abrir menú"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-800 transition hover:bg-neutral-100 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <nav className="hidden items-center gap-6 md:flex">
              <Link
                href="/"
                className="text-sm font-medium text-neutral-700 transition hover:text-brand"
              >
                Catálogo
              </Link>
              <Link
                href="/politicas"
                className="text-sm font-medium text-neutral-700 transition hover:text-brand"
              >
                Políticas
              </Link>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="text-sm font-medium text-neutral-700 transition hover:text-brand"
              >
                Guía de talles
              </button>
            </nav>
          </div>

          {/* Centro: Logo Zona Fan */}
          <Link
            href="/"
            aria-label="Zona Fan - Inicio"
            className="flex items-center justify-center transition-transform duration-200 hover:scale-105 hover:opacity-85 active:scale-95"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/img/logo.svg"
              alt="Zona Fan"
              className="h-11 w-11 shrink-0 object-contain"
            />
          </Link>

          {/* Derecha: Carrito */}
          <div className="flex flex-1 items-center justify-end gap-3">
            <button
              type="button"
              onClick={openCart}
              aria-label="Abrir pedido"
              className="relative flex h-10 items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 text-sm font-medium text-neutral-950 transition hover:border-brand hover:bg-neutral-50 active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Pedido</span>
              {isHydrated && totalItems > 0 && (
                <span
                  key={totalItems}
                  className="zf-badge-pop flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white"
                >
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Menú desplegable mobile */}
        {mobileMenuOpen && (
          <div className="border-t border-neutral-200 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
              >
                Catálogo
              </Link>
              <Link
                href="/politicas"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
              >
                Políticas
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowSizeGuide(true);
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-900 hover:bg-neutral-100"
              >
                Guía de talles
              </button>
            </nav>
          </div>
        )}
      </header>

      <SizeGuideModal
        open={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
      />
    </>
  );
}
