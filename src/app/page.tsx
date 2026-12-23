import type { Metadata } from "next";
import { CatalogClient } from "@/components/CatalogClient";
import { getPublicCatalogData } from "@/lib/catalog-data";
import { CLUB_LABELS } from "@/lib/stock";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Club, GarmentType } from "@/types/database";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ club?: string; tipo?: string }>;
}

type TipoFilter = "todos" | GarmentType | "camiseta";

const VALID_CLUBS = new Set<Club>(["river", "boca", "argentina"]);
const VALID_TIPOS = new Set<Exclude<TipoFilter, "todos">>([
  "remera",
  "musculosa",
  "camiseta",
]);

const TIPO_SEO_LABELS: Record<Exclude<TipoFilter, "todos">, string> = {
  remera: "Remeras oversize",
  musculosa: "Musculosas",
  camiseta: "Camisetas",
};

export async function generateMetadata({
  searchParams,
}: HomePageProps): Promise<Metadata> {
  const params = await searchParams;
  const club =
    params.club && VALID_CLUBS.has(params.club as Club)
      ? (params.club as Club)
      : null;
  const tipo =
    params.tipo && VALID_TIPOS.has(params.tipo as Exclude<TipoFilter, "todos">)
      ? (params.tipo as Exclude<TipoFilter, "todos">)
      : null;

  const query = new URLSearchParams();
  if (club) query.set("club", club);
  if (tipo) query.set("tipo", tipo);
  const queryString = query.toString();
  const canonicalPath = queryString ? `/?${queryString}` : "/";

  if (!club && !tipo) {
    const title = "Zona Fan (@zona.fann) — Indumentaria urbana de fútbol";
    const description =
      "Catálogo de remeras oversize y musculosas a pedido de River Plate, Boca Juniors y Argentina. Pedidos directos por WhatsApp.";
    return {
      title,
      description,
      alternates: { canonical: "/" },
      openGraph: {
        type: "website",
        locale: "es_AR",
        url: SITE_URL,
        siteName: SITE_NAME,
        title,
        description,
      },
    };
  }

  const parts: string[] = [];
  if (tipo) parts.push(TIPO_SEO_LABELS[tipo]);
  else parts.push("Indumentaria");
  if (club) parts.push(`de ${CLUB_LABELS[club]}`);

  const heading = parts.join(" ");
  const title = `${heading} — Zona Fan`;
  const description = `Comprá ${heading.toLowerCase()} estampadas a pedido en Zona Fan (@zona.fann). Envíos a todo el país y pedidos por WhatsApp.`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "website",
      locale: "es_AR",
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      title,
      description,
    },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [params, data] = await Promise.all([
    searchParams,
    getPublicCatalogData(),
  ]);

  const initialClub =
    params.club && VALID_CLUBS.has(params.club as Club)
      ? (params.club as Club)
      : "todos";

  const initialTipo: TipoFilter =
    params.tipo && VALID_TIPOS.has(params.tipo as Exclude<TipoFilter, "todos">)
      ? (params.tipo as Exclude<TipoFilter, "todos">)
      : "todos";

  return (
    <CatalogClient
      productos={data.productos}
      stockBase={data.stockBase}
      initialClub={initialClub}
      initialTipo={initialTipo}
      isDemoMode={data.isDemoMode}
      errorMessage={data.errorMessage}
    />
  );
}
