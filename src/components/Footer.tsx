import Link from "next/link";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { InstagramIcon } from "@/components/InstagramIcon";
import { buildDirectWhatsAppUrl } from "@/lib/whatsapp";

const SOCIAL_BUTTON_CLASS =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/25 bg-white px-4 text-xs font-semibold text-neutral-950 shadow-xs transition hover:-translate-y-0.5 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white active:scale-95";

export function Footer() {
  const whatsappUrl = buildDirectWhatsAppUrl();

  return (
    <footer className="relative z-10 mt-20 border-t border-white/15 bg-brand text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/img/logoblanco.svg"
              alt="Zona Fan"
              className="h-12 w-12 object-contain"
            />
            <p className="max-w-sm text-sm leading-relaxed text-white/90">
              Indumentaria urbana de fútbol estampada a pedido. Remeras oversize
              y musculosas de tu equipo en negro y blanco.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Catálogo
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-white/85">
              <li>
                <Link
                  href="/?club=river"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  River Plate
                </Link>
              </li>
              <li>
                <Link
                  href="/?club=boca"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  Boca Juniors
                </Link>
              </li>
              <li>
                <Link
                  href="/?club=argentina"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  Argentina
                </Link>
              </li>
              <li>
                <Link
                  href="/?tipo=remera"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  Remeras oversize
                </Link>
              </li>
              <li>
                <Link
                  href="/?tipo=musculosa"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  Musculosas
                </Link>
              </li>
              <li>
                <Link
                  href="/?tipo=camiseta"
                  prefetch={false}
                  className="underline-offset-4 transition hover:text-white hover:underline"
                >
                  Camisetas
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Contacto y Pedidos
            </h3>
            <p className="mt-3 text-sm text-white/90">
              Envíos a todo el país. Escribinos o seguinos en redes.
            </p>
            <div className="mt-4 flex flex-col items-start gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={SOCIAL_BUTTON_CLASS}
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                WhatsApp directo
              </a>

              <a
                href="https://www.instagram.com/zona.fann/"
                target="_blank"
                rel="noopener noreferrer"
                className={SOCIAL_BUTTON_CLASS}
              >
                <InstagramIcon className="h-4 w-4 shrink-0" />
                Instagram: @zona.fann
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/20 pt-6 text-xs text-white/85 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Zona Fan{" "}
            <span className="font-semibold text-white">@zona.fann</span>. Todos
            los derechos reservados.
          </p>
          <p>Envíos a todo el país · Pedidos por WhatsApp</p>
        </div>
      </div>
    </footer>
  );
}
