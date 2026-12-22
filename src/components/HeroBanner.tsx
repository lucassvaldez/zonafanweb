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
  shortTitle: string;
  subtitle: string;
  crestSrc: string;
  wideDesktop?: boolean;
}[] = [
  {
    club: "river",
    title: "River Plate",
    shortTitle: "River",
    subtitle: "Remeras oversize & musculosas",
    crestSrc: "/brand/img/river.svg",
  },
  {
    club: "boca",
    title: "Boca Juniors",
    shortTitle: "Boca",
    subtitle: "Remeras oversize & musculosas",
    crestSrc: "/brand/img/boca.svg",
  },
  {
    club: "argentina",
    title: "Argentina",
    shortTitle: "Argentina",
    subtitle: "Remeras oversize & musculosas",
    crestSrc: "/brand/img/argentina.svg",
    wideDesktop: true,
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
      className="zf-hero-enter relative mb-5 overflow-hidden rounded-2xl bg-neutral-950 text-white sm:mb-7 sm:rounded-3xl"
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
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/65 via-transparent to-neutral-950/25"
      />

      <div className="relative grid grid-cols-1 gap-3 px-4 py-4 sm:gap-6 sm:px-8 sm:py-7 lg:grid-cols-12 lg:items-center lg:gap-8 lg:px-10 lg:py-8">
        {/* Columna izquierda: Mensaje principal */}
        <div className="lg:col-span-7">
          <a
            href="https://www.instagram.com/zona.fann/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-semibold text-white backdrop-blur-xs transition hover:border-brand hover:bg-brand hover:text-white sm:h-8 sm:gap-2 sm:px-3.5 sm:text-xs"
          >
            <InstagramIcon className="h-3.5 w-3.5 shrink-0" />
            Instagram: @zona.fann
          </a>

          <h1 className="mt-2.5 text-[22px] leading-[1.12] font-extrabold tracking-tight text-white sm:mt-3.5 sm:text-3xl lg:text-[38px] lg:leading-[1.08]">
            Vestí y llevá tus colores a todos lados
          </h1>

          <p className="mt-1.5 max-w-xl text-[12px] leading-snug text-neutral-300 sm:mt-2.5 sm:text-sm sm:leading-relaxed">
            Remeras oversize y musculosas de tu equipo, 100% algodón 24.1. Diseños exclusivos estampados en DTF.
          </p>

          {/* CTAs: 50/50% en mobile, en línea desde sm */}
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="group inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-hover active:scale-[0.98] sm:h-10 sm:w-auto sm:gap-2 sm:px-5 sm:text-sm"
            >
              <span className="sm:hidden">Catálogo</span>
              <span className="hidden sm:inline">Ver catálogo</span>
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5 sm:h-4 sm:w-4" />
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-3 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:border-brand hover:bg-brand/15 active:scale-[0.98] sm:h-10 sm:w-auto sm:gap-2 sm:px-5 sm:text-sm"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="sm:hidden">Consultar</span>
              <span className="hidden sm:inline">Consultar por WhatsApp</span>
            </a>
          </div>

          {/* Beneficios: 3 columnas compactas en mobile, fila simple desde sm */}
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-neutral-950/45 px-2 py-2 text-center backdrop-blur-xs sm:mt-5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:text-left sm:backdrop-blur-none">
            <span className="flex flex-col items-center gap-0.5 text-[9.5px] leading-tight text-neutral-200 sm:flex-row sm:gap-1.5 sm:text-xs sm:text-neutral-300">
              <Shirt className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span>Diseños exclusivos</span>
            </span>
            <span className="flex flex-col items-center gap-0.5 text-[9.5px] leading-tight text-neutral-200 sm:flex-row sm:gap-1.5 sm:text-xs sm:text-neutral-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span>Talles S al 2XL</span>
            </span>
            <span className="flex flex-col items-center gap-0.5 text-[9.5px] leading-tight text-neutral-200 sm:flex-row sm:gap-1.5 sm:text-xs sm:text-neutral-300">
              <Truck className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span>Envíos a todo el país</span>
            </span>
          </div>
        </div>

        {/* Columna derecha: 3 botones horizontales (33% c/u) en mobile, bento 2+1 en desktop */}
        <div className="lg:col-span-5">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-2.5">
            {CLUB_CARDS.map((card) =>
              card.wideDesktop ? (
                <button
                  key={card.club}
                  type="button"
                  onClick={() => handleClubClick(card.club)}
                  aria-label={`Ver modelos de ${card.title}`}
                  className="group flex h-11 w-full flex-row items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-neutral-950/55 px-2 text-left backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand/60 hover:bg-neutral-950/70 active:scale-[0.98] sm:col-span-2 sm:h-auto sm:justify-between sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.crestSrc}
                      alt={`Escudo de ${card.title}`}
                      className="h-6 w-6 shrink-0 object-contain transition duration-300 group-hover:scale-105 sm:h-9 sm:w-9"
                    />
                    <div className="hidden min-w-0 sm:block">
                      <p className="truncate text-sm font-semibold leading-tight text-white">
                        {card.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                        {card.subtitle}
                      </p>
                    </div>
                  </div>
                  {/* Etiqueta compacta mobile: "Ver" + flechita */}
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-white sm:hidden">
                    Ver
                    <ArrowUpRight className="h-3 w-3 text-brand" />
                  </span>
                  {/* Flecha circular desktop */}
                  <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-200 transition group-hover:border-brand group-hover:bg-brand group-hover:text-white sm:flex">
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </button>
              ) : (
                <button
                  key={card.club}
                  type="button"
                  onClick={() => handleClubClick(card.club)}
                  aria-label={`Ver modelos de ${card.title}`}
                  className="group flex h-11 w-full flex-row items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-neutral-950/55 px-2 text-left backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand/60 hover:bg-neutral-950/70 active:scale-[0.98] sm:h-auto sm:min-h-[140px] sm:flex-col sm:items-stretch sm:justify-between sm:rounded-2xl sm:p-4"
                >
                  <div className="flex shrink-0 items-center justify-center sm:w-full sm:flex-1 sm:py-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.crestSrc}
                      alt={`Escudo de ${card.title}`}
                      className="h-6 w-6 object-contain transition duration-300 group-hover:scale-105 sm:h-14 sm:w-14"
                    />
                  </div>
                  {/* Etiqueta compacta mobile: "Ver" + flechita */}
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-white sm:hidden">
                    Ver
                    <ArrowUpRight className="h-3 w-3 text-brand" />
                  </span>
                  {/* Contenido completo desktop */}
                  <div className="hidden w-full items-end justify-between gap-2 sm:flex">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold leading-tight text-white">
                        {card.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-neutral-400">
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-neutral-200 transition group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
