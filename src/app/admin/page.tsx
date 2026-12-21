import Link from "next/link";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { sortStockRows } from "@/lib/catalog-data";
import { sortProductsAlphabetically } from "@/lib/stock";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import type { ProductoRow, StockBaseRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-sm">
          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
            Configuración pendiente
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-neutral-950">
            Conectá tu proyecto de Supabase
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            El panel de administración está protegido con autenticación real de
            Supabase Auth. Para activarlo:
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-neutral-700">
            <li>
              Ejecutá el archivo{" "}
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/schema.sql
              </code>{" "}
              en el SQL Editor de tu proyecto Supabase.
            </li>
            <li>
              Creá tu usuario administrador en{" "}
              <strong>Authentication → Users</strong> y deshabilitá los
              registros públicos (<em>Allow new users to sign up</em>).
            </li>
            <li>
              Copiá{" "}
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">
                .env.example
              </code>{" "}
              a{" "}
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">
                .env.local
              </code>{" "}
              con tu URL y anon key.
            </li>
          </ol>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-neutral-950 px-5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const [stockRes, productosRes] = await Promise.all([
    supabase
      .from("stock_base")
      .select("id, tipo, color, talle_real, disponible, updated_at"),
    supabase
      .from("productos")
      .select("id, nombre, slug, club, tipo, color, color_personalizado, es_camiseta_jugador, talles_personalizados, imagen_url, imagenes_urls, imagenes_por_color, precio, precio_descuento, descripcion, activo, created_at, updated_at")
      .order("nombre", { ascending: true }),
  ]);

  const initialStock = sortStockRows((stockRes.data ?? []) as StockBaseRow[]);
  const initialProducts = sortProductsAlphabetically(
    (productosRes.data ?? []) as ProductoRow[]
  );

  return (
    <AdminDashboard
      userEmail={user.email ?? "admin"}
      initialStock={initialStock}
      initialProducts={initialProducts}
    />
  );
}
