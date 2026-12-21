import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getProductById } from "@/lib/catalog-data";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const { producto } = await getProductById(id);

  if (!producto) {
    return { title: "Producto no encontrado — Zona Fan" };
  }

  return {
    title: `${producto.nombre} — Zona Fan`,
    description:
      producto.descripcion ??
      `Pedí ${producto.nombre} en Zona Fan (@zona.fann) por WhatsApp.`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const { producto, related, stockBase } = await getProductById(id);

  if (!producto) {
    notFound();
  }

  return (
    <ProductDetailClient
      producto={producto}
      related={related}
      stockBase={stockBase}
    />
  );
}
