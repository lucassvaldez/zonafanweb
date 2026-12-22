import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getProductBySlugOrId } from "@/lib/catalog-data";

export const runtime = "nodejs";
export const revalidate = 3600;

interface OgProductRouteContext {
  params: Promise<{ slug: string }>;
}

const IMAGE_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

async function buildProductOgJpeg(
  rawSlug: string
): Promise<{ buffer: Buffer } | { status: number; message: string }> {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // Keep raw value if malformed
  }
  const cleanSlug = decoded.replace(/\.jpe?g$/i, "").trim();

  if (!cleanSlug) {
    return { status: 400, message: "Missing product slug" };
  }

  const { producto } = await getProductBySlugOrId(cleanSlug);
  if (!producto || !producto.imagen_url) {
    return { status: 404, message: "Product not found" };
  }

  let inputBuffer: Buffer;
  try {
    if (/^https?:\/\//i.test(producto.imagen_url)) {
      const upstream = await fetch(producto.imagen_url, {
        next: { revalidate: 3600 },
      });
      if (!upstream.ok) {
        return { status: 502, message: "Image fetch failed" };
      }
      inputBuffer = Buffer.from(await upstream.arrayBuffer());
    } else {
      const relative = producto.imagen_url.replace(/^\/+/, "");
      const fullPath = path.join(process.cwd(), "public", relative);
      inputBuffer = await readFile(fullPath);
    }
  } catch {
    return { status: 502, message: "Unable to load product image" };
  }

  try {
    // Baseline JPEG (sin progressive ni mozjpeg) para máxima compatibilidad con
    // el parser de miniaturas de WhatsApp e Instagram.
    const jpegBuffer = await sharp(inputBuffer)
      .resize(800, 800, { fit: "cover", position: "centre" })
      .jpeg({ quality: 82, progressive: false })
      .toBuffer();

    return { buffer: jpegBuffer };
  } catch {
    return { status: 500, message: "Image conversion failed" };
  }
}

export async function GET(
  _request: Request,
  context: OgProductRouteContext
) {
  const { slug } = await context.params;
  const result = await buildProductOgJpeg(slug);

  if (!("buffer" in result)) {
    return new NextResponse(result.message, { status: result.status });
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(result.buffer.byteLength),
      "Cache-Control": IMAGE_CACHE_CONTROL,
    },
  });
}

export async function HEAD(
  _request: Request,
  context: OgProductRouteContext
) {
  const { slug } = await context.params;
  const result = await buildProductOgJpeg(slug);

  if (!("buffer" in result)) {
    return new NextResponse(null, { status: result.status });
  }

  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(result.buffer.byteLength),
      "Cache-Control": IMAGE_CACHE_CONTROL,
    },
  });
}
