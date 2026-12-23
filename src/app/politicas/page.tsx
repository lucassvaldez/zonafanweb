import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, PackageCheck } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Políticas de cambios y devoluciones — Zona Fan",
  description:
    "Conocé nuestras políticas de producción a pedido, control de calidad, cambios y devoluciones en Zona Fan.",
  alternates: {
    canonical: "/politicas",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    title: "Políticas de cambios y devoluciones — Zona Fan",
    description:
      "Conocé nuestras políticas de producción a pedido, control de calidad, cambios y devoluciones en Zona Fan.",
  },
};

export default function PoliticasPage() {
  const whatsappUrl = buildDirectWhatsAppUrl();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>

      <header className="mt-6 border-b border-neutral-200 pb-6">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">
          Zona Fan
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
          Políticas de cambios y devoluciones
        </h1>
        <p className="mt-3 text-base leading-relaxed text-neutral-600">
          Información importante sobre nuestra modalidad de trabajo a pedido y el
          control de calidad previo a cada entrega.
        </p>
      </header>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral-950">
                Prendas realizadas a pedido
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Todas nuestras remeras y prendas se estampan y preparan{" "}
                <strong className="font-semibold text-neutral-950">
                  a pedido
                </strong>{" "}
                especialmente para cada cliente: no trabajamos con stock masivo
                sino que cada pedido se prepara de forma individual, haciendo que{" "}
                <strong className="font-semibold text-neutral-950">
                  cada prenda sea única
                </strong>
                . Por este motivo,{" "}
                <strong className="font-semibold text-neutral-950">
                  no podemos ofrecer cambios ni devoluciones
                </strong>{" "}
                una vez confirmado el pedido.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral-950">
                Control de calidad antes de la entrega
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Para tu tranquilidad, cada prenda es{" "}
                <strong className="font-semibold text-neutral-950">
                  controlada por nuestro personal antes de realizar la entrega
                </strong>
                , verificando cuidadosamente la confección y el estampado por si
                presenta algún problema o falla.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white">
              <WhatsAppIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral-950">
                ¿Tenés dudas sobre tu talle o pedido?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Te recomendamos revisar la{" "}
                <strong className="font-semibold text-neutral-950">
                  Guía de talles
                </strong>{" "}
                antes de confirmar tu compra. Si necesitás ayuda, escribinos por
                WhatsApp y te asesoramos.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 active:scale-95"
              >
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
