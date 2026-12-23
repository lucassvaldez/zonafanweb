import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import {
  getProductBySlugOrId,
  getPublicCatalogData,
} from "@/lib/catalog-data";
import { getProductPath } from "@/lib/slug";
import {
  CLUB_LABELS,
  formatPriceARS,
  getProductImages,
  getProductPricing,
  getProductTypeLabel,
} from "@/lib/stock";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const { productos } = await getPublicCatalogData();
    return productos
      .map((p) => p.slug?.trim())
      .filter((s): s is string => Boolean(s))
      .map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

interface ProductSlugPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { producto } = await getProductBySlugOrId(slug);

  if (!producto) {
    return { title: "Producto no encontrado — Zona Fan" };
  }

  const pricing = getProductPricing(producto);
  const price = formatPriceARS(pricing.effectivePrice);
  const discountTag =
    pricing.hasDiscount && pricing.discountPercent !== null
      ? `-${pricing.discountPercent}% OFF`
      : null;
  const priceSummary = price
    ? discountTag
      ? `${price} (${discountTag})`
      : price
    : null;
  const title = priceSummary
    ? `${producto.nombre} (${priceSummary}) — Zona Fan`
    : `${producto.nombre} — Zona Fan`;
  const rawDescription = producto.descripcion
    ? priceSummary
      ? `${priceSummary} · ${producto.descripcion}`
      : producto.descripcion
    : `${getProductTypeLabel(producto)} de ${CLUB_LABELS[producto.club]}${
        priceSummary ? ` · ${priceSummary}` : ""
      }. Pedí directo por WhatsApp en Zona Fan (@zona.fann).`;
  const normalizedDescription = rawDescription.replace(/\s+/g, " ").trim();
  const description =
    normalizedDescription.length > 160
      ? `${normalizedDescription.slice(0, 157).trimEnd()}…`
      : normalizedDescription;
  const canonicalPath = getProductPath(producto);
  const ogSlug = producto.slug?.trim() || producto.id;
  const ogImageUrl = `${SITE_URL}/api/og/producto/${encodeURIComponent(ogSlug)}.jpg?v=2`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "es_AR",
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          type: "image/jpeg",
          width: 800,
          height: 800,
          alt: `${producto.nombre} — Zona Fan`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ProductSlugPage({
  params,
}: ProductSlugPageProps) {
  const { slug } = await params;
  const { producto, related, stockBase } = await getProductBySlugOrId(slug);

  if (!producto) {
    notFound();
  }

  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // Keep raw value
  }

  if (producto.slug && decoded !== producto.slug) {
    permanentRedirect(getProductPath(producto));
  }

  const pricing = getProductPricing(producto);
  const canonicalUrl = `${SITE_URL}${getProductPath(producto)}`;
  const productImages = getProductImages(producto).map((img) =>
    /^https?:\/\//i.test(img.trim())
      ? img.trim()
      : `${SITE_URL}${img.trim().startsWith("/") ? "" : "/"}${img.trim()}`
  );
  const description = (
    producto.descripcion ||
    `${getProductTypeLabel(producto)} de ${CLUB_LABELS[producto.club]} estampada a pedido en Zona Fan.`
  )
    .replace(/\s+/g, " ")
    .trim();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    image: productImages.length > 0 ? productImages : undefined,
    description,
    sku: producto.slug?.trim() || producto.id,
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    ...(pricing.effectivePrice !== null
      ? {
          offers: {
            "@type": "Offer",
            url: canonicalUrl,
            priceCurrency: "ARS",
            price: pricing.effectivePrice.toFixed(2),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd),
        }}
      />
      <ProductDetailClient
        producto={producto}
        related={related}
        stockBase={stockBase}
      />
    </>
  );
}
