import { CatalogClient } from "@/components/CatalogClient";
import { getPublicCatalogData } from "@/lib/catalog-data";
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
