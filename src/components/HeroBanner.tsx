"use client";

import { ArrowDownRight, ArrowUpRight, ShieldCheck, Shirt, Truck } from "lucide-react";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { InstagramIcon } from "@/components/InstagramIcon";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";
import type { Club } from "@/types/database";

interface HeroBannerProps {
  onSelectClub: (club: Club) => void;
}

const CLUB_CARDS: readonly {
  club: Club;
  title: string;
  subtitle: string;
  crestSrc: string;
  comingSoon?: boolean;
}[] = [
  {
    club: "river",
    title: "River Plate",
    subtitle: "Remeras oversize & musculosas",
    crestSrc: "/brand/img/river.svg",
  },
  {
    club: "boca",
    title: "Boca Juniors",
    subtitle: "Remeras oversize & musculosas",
    crestSrc: "/brand/img/boca.svg",
  },
  {
    club: "argentina",
    title: "Argentina",
    subtitle: "Próximamente",
    crestSrc: "/brand/img/argentina.svg",
    comingSoon: true,
  },
];

export function HeroBanner({ onSelectClub }: HeroBannerProps) {
  const whatsappUrl = buildDirectWhatsAppUrl();

  function scrollToCatalog() {
    const el = document.getElementById("catalogo");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleClubClick(club: Club) {
    onSelectClub(club);
    scrollToCatalog();
  }

  return (
    <section
      aria-label="Banner principal Zona Fan"
      className="relative mb-10 overflow-hidden rounded-3xl bg-neutral-950 text-white"
    >
      {/* Imagen de fondo real + overlays para máxima legibilidad */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/img/banner.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/65 to-neutral-950/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/60 via-transparent to-neutral-950/20"
      />

      <div className="relative grid grid-cols-1 gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-12 lg:py-14">
        {/* Columna izquierda: Mensaje principal */}
        <div className="lg:col-span-7">
          <a
            href="https://www.instagram.com/zona.fann/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-xs transition hover:border-brand hover:bg-brand hover:text-white"
          >
            <InstagramIcon className="h-4 w-4 shrink-0" />
            Instagram: @zona.fann
          </a>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.08]">
            Vestí y llevá tus colores a todos lados
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Remeras oversize y musculosas de tu equipo, 100% algodón 24.1.
            <br />
            Talles de S al 2XL en negro y blanco.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Ver catálogo
              <ArrowDownRight className="h-4 w-4" />
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 text-sm font-medium text-white transition hover:border-brand hover:bg-brand/15"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Consultar por WhatsApp
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <Shirt className="h-3.5 w-3.5 text-brand" />
              Diseños exclusivos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" />
              Talles S al 2XL
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-brand" />
              Envíos a todo el país
            </span>
          </div>
        </div>

        {/* Columna derecha: Bento grid (2 cuadradas arriba + Argentina abajo) */}
        <div className="lg:col-span-5">
          <div className="grid grid-cols-2 gap-3">
            {CLUB_CARDS.map((card) =>
              card.comingSoon ? (
                <button
                  key={card.club}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="col-span-2 flex w-full cursor-not-allowed items-center justify-between rounded-2xl border border-white/15 bg-neutral-950/45 px-5 py-4 text-left opacity-80 backdrop-blur-md"
                >
                  <div className="flex items-center gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.crestSrc}
                      alt={`Escudo de ${card.title}`}
                      className="h-9 w-9 shrink-0 object-contain opacity-80"
                    />
                    <div>
                      <p className="text-sm font-semibold text-neutral-200">
                        {card.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {card.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[10px] font-semibold tracking-wide text-[#7cd4f5] uppercase">
                    Próximamente
                  </span>
                </button>
              ) : (
                <button
                  key={card.club}
                  type="button"
                  onClick={() => handleClubClick(card.club)}
                  className="group flex aspect-square w-full flex-col justify-between rounded-2xl border border-white/20 bg-neutral-950/55 p-5 text-left backdrop-blur-md transition hover:border-brand/60 hover:bg-neutral-950/70"
                >
                  <div className="flex w-full flex-1 items-center justify-center py-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.crestSrc}
                      alt={`Escudo de ${card.title}`}
                      className="h-16 w-16 object-contain transition duration-300 group-hover:scale-105 sm:h-20 sm:w-20"
                    />
                  </div>
                  <div className="flex w-full items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {card.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-neutral-400">
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-200 transition group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
