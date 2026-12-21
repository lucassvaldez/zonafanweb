"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  LogOut,
  SlidersHorizontal,
  Shirt,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { StockSwitchesPanel } from "@/components/admin/StockSwitchesPanel";
import { ProductsManagerPanel } from "@/components/admin/ProductsManagerPanel";
import type { ProductoRow, StockBaseRow } from "@/types/database";

interface AdminDashboardProps {
  userEmail: string;
  initialStock: StockBaseRow[];
  initialProducts: ProductoRow[];
}

export function AdminDashboard({
  userEmail,
  initialStock,
  initialProducts,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"stock" | "productos">("stock");
  const [stockRows, setStockRows] = useState<StockBaseRow[]>(initialStock);
  const [products, setProducts] = useState<ProductoRow[]>(initialProducts);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const baseStockRows = stockRows.filter(
    (row) => row.color === "negro" || row.color === "blanco"
  );
  const activeStockCount = baseStockRows.filter((row) => row.disponible).length;
  const visibleProductsCount = products.filter((p) => p.activo).length;

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Cabecera */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-semibold text-neutral-600">
            Administración · noindex
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-950">
            Panel Zona Fan
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Sesión iniciada como{" "}
            <strong className="font-semibold text-neutral-800">
              {userEmail}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver catálogo
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-neutral-950 px-4 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Tabs principales */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("stock")}
          className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition ${
            activeTab === "stock"
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-950"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Switches de stock
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              activeTab === "stock"
                ? "bg-white/20 text-white"
                : "bg-neutral-100 text-neutral-700"
            }`}
          >
            {activeStockCount}/{baseStockRows.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("productos")}
          className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition ${
            activeTab === "productos"
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-neutral-950"
          }`}
        >
          <Shirt className="h-4 w-4" />
          Gestión de productos
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              activeTab === "productos"
                ? "bg-white/20 text-white"
                : "bg-neutral-100 text-neutral-700"
            }`}
          >
            {visibleProductsCount}/{products.length}
          </span>
        </button>
      </div>

      {/* Contenido */}
      {activeTab === "stock" ? (
        <StockSwitchesPanel
          initialStock={stockRows}
          onStockChange={setStockRows}
        />
      ) : (
        <ProductsManagerPanel
          initialProducts={products}
          onProductsChange={setProducts}
        />
      )}
    </div>
  );
}
