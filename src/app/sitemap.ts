import type { MetadataRoute } from "next";
import { getPublicCatalogData } from "@/lib/catalog-data";
import { getProductPath } from "@/lib/slug";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const CATEGORY_PATHS = [
  "/?club=river",
  "/?club=boca",
  "/?club=argentina",
  "/?tipo=remera",
  "/?tipo=musculosa",
  "/?tipo=camiseta",
] as const;

const FALLBACK_DATE = new Date("2026-01-01T00:00:00.000Z");
const POLICIES_LAST_MODIFIED = new Date("2026-12-23T00:00:00.000Z");

function getProductLastModified(p: {
  updated_at?: string | null;
  created_at?: string | null;
}): Date {
  const raw = p.updated_at || p.created_at;
  if (!raw) return FALLBACK_DATE;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_DATE : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { productos } = await getPublicCatalogData();
  const activeProducts = productos.filter((p) => p.activo);

  const productRoutes: MetadataRoute.Sitemap = activeProducts.map((p) => ({
    url: `${SITE_URL}${getProductPath(p)}`,
    lastModified: getProductLastModified(p),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const latestProductDate = activeProducts.reduce<Date>((latest, p) => {
    const current = getProductLastModified(p);
    return current > latest ? current : latest;
  }, FALLBACK_DATE);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: latestProductDate,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/politicas`,
      lastModified: POLICIES_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    ...CATEGORY_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: latestProductDate,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  return [...staticRoutes, ...productRoutes];
}
