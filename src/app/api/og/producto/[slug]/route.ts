import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getProductBySlugOrId } from "@/lib/catalog-data";

export const runtime = "nodejs";

interface OgProductRouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: Request,
  context: OgProductRouteContext
) {
  const { slug: rawSlug } = await context.params;
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // Keep raw value if malformed
  }
  const cleanSlug = decoded.replace(/\.jpe?g$/i, "").trim();

  if (!cleanSlug) {
    return new NextResponse("Missing product slug", { status: 400 });
  }

  const { producto } = await getProductBySlugOrId(cleanSlug);
  if (!producto || !producto.imagen_url) {
    return new NextResponse("Product not found", { status: 404 });
  }

  let inputBuffer: Buffer;
  try {
    if (/^https?:\/\//i.test(producto.imagen_url)) {
      const upstream = await fetch(producto.imagen_url, {
        next: { revalidate: 3600 },
      });
      if (!upstream.ok) {
        return new NextResponse("Image fetch failed", { status: 502 });
      }
      inputBuffer = Buffer.from(await upstream.arrayBuffer());
    } else {
      const relative = producto.imagen_url.replace(/^\/+/, "");
      const fullPath = path.join(process.cwd(), "public", relative);
      inputBuffer = await readFile(fullPath);
    }
  } catch {
    return new NextResponse("Unable to load product image", { status: 502 });
  }

  try {
    const jpegBuffer = await sharp(inputBuffer)
      .resize(800, 800, { fit: "cover", position: "centre" })
      .jpeg({ quality: 82, mozjpeg: true, progressive: true })
      .toBuffer();

    return new NextResponse(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(jpegBuffer.byteLength),
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new NextResponse("Image conversion failed", { status: 500 });
  }
}
