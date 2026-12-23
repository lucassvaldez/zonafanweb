import { NextResponse } from "next/server";
import { getPublicCatalogData } from "@/lib/catalog-data";
import { getProductPath } from "@/lib/slug";
import {
  CLUB_LABELS,
  getProductImages,
  getProductPricing,
  getProductTypeLabel,
} from "@/lib/stock";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatMerchantPrice(amount: number): string {
  return `${amount.toFixed(2)} ARS`;
}

function toAbsoluteUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${SITE_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export async function GET() {
  const { productos } = await getPublicCatalogData();

  const itemsXml = productos
    .filter((p) => p.activo)
    .map((producto) => {
      const pricing = getProductPricing(producto);
      if (pricing.originalPrice === null || pricing.originalPrice <= 0) {
        return null;
      }

      const images = getProductImages(producto).map(toAbsoluteUrl);
      if (images.length === 0) {
        return null;
      }

      const id = producto.slug?.trim() || producto.id;
      const link = `${SITE_URL}${getProductPath(producto)}`;
      const title = `${producto.nombre} — ${SITE_NAME}`;
      const rawDescription = producto.descripcion
        ? producto.descripcion
        : `${getProductTypeLabel(producto)} de ${CLUB_LABELS[producto.club]} estampada a pedido. Pedí directo por WhatsApp en ${SITE_NAME}.`;
      const description = rawDescription.replace(/\s+/g, " ").trim();

      const [mainImage, ...additionalImages] = images;
      const additionalImagesXml = additionalImages
        .slice(0, 10)
        .map(
          (img) =>
            `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`
        )
        .join("\n");

      const salePriceXml =
        pricing.hasDiscount && pricing.discountPrice !== null
          ? `\n      <g:sale_price>${formatMerchantPrice(pricing.discountPrice)}</g:sale_price>`
          : "";

      return [
        "    <item>",
        `      <g:id>${escapeXml(id)}</g:id>`,
        `      <g:title>${escapeXml(title)}</g:title>`,
        `      <g:description>${escapeXml(description)}</g:description>`,
        `      <g:link>${escapeXml(link)}</g:link>`,
        `      <g:image_link>${escapeXml(mainImage)}</g:image_link>`,
        additionalImagesXml,
        "      <g:condition>new</g:condition>",
        "      <g:availability>in_stock</g:availability>",
        `      <g:price>${formatMerchantPrice(pricing.originalPrice)}</g:price>${salePriceXml}`,
        `      <g:brand>${escapeXml(SITE_NAME)}</g:brand>`,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .filter((item): item is string => item !== null)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>Catálogo de indumentaria urbana de fútbol a pedido de ${escapeXml(SITE_NAME)}.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
