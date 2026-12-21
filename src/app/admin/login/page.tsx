import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-neutral-950">
            Falta configurar Supabase
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Para habilitar el acceso al panel de administración con Supabase
            Auth, primero completá{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">
              .env.local
            </code>{" "}
            con tu proyecto de Supabase y ejecutá{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">
              supabase/schema.sql
            </code>
            .
          </p>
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

  if (user) {
    redirect("/admin");
  }

  return <AdminLoginForm />;
}
