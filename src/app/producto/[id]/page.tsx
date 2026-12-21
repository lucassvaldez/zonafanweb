import { notFound, permanentRedirect } from "next/navigation";
import { getProductBySlugOrId } from "@/lib/catalog-data";
import { getProductPath } from "@/lib/slug";

export const revalidate = 30;

interface LegacyProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function LegacyProductRedirectPage({
  params,
}: LegacyProductPageProps) {
  const { id } = await params;
  const { producto } = await getProductBySlugOrId(id);

  if (!producto) {
    notFound();
  }

  permanentRedirect(getProductPath(producto));
}
