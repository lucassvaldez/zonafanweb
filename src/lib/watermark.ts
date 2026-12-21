export type WatermarkMode = "corner" | "corner_and_pattern";

export interface WatermarkOptions {
  mode?: WatermarkMode;
  maxDimension?: number;
}

const WATERMARK_HANDLE = "@zona.fann";
const LOGO_PATH = "/brand/img/logo.svg";

let cachedLogoPromise: Promise<HTMLImageElement | null> | null = null;

function loadBrandLogo(): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (cachedLogoPromise) return cachedLogoPromise;

  cachedLogoPromise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedLogoPromise = null;
      resolve(null);
    };
    img.src = LOGO_PATH;
  });

  return cachedLogoPromise;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawInstagramIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  strokeColor: string
) {
  const strokeWidth = Math.max(1.5, size * 0.11);
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Cuadrado redondeado exterior
  drawRoundedRect(ctx, x, y, size, size, size * 0.28);
  ctx.stroke();

  // Lente central
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size * 0.21, 0, Math.PI * 2);
  ctx.stroke();

  // Punto flash superior derecho
  ctx.beginPath();
  ctx.arc(x + size * 0.74, y + size * 0.26, strokeWidth * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

async function decodeImageSource(
  file: File
): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback a HTMLImageElement si createImageBitmap falla con algún formato
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("No se pudo leer la imagen."));
    el.src = objectUrl;
  });

  return {
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Estampa una marca de agua de Zona Fan (logo ZF + ícono Instagram + @zona.fann)
 * directamente en los píxeles de la imagen usando HTML5 Canvas antes de subirla.
 */
export async function applyBrandWatermark(
  file: File,
  options: WatermarkOptions = {}
): Promise<File> {
  if (typeof window === "undefined") return file;

  const mode: WatermarkMode = options.mode ?? "corner";
  const maxDimension = options.maxDimension ?? 1600;

  let cleanup: (() => void) | null = null;

  try {
    const decoded = await decodeImageSource(file);
    cleanup = decoded.cleanup;

    const longestSide = Math.max(decoded.width, decoded.height);
    const scale = longestSide > maxDimension ? maxDimension / longestSide : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    // 1. Foto base
    ctx.drawImage(decoded.source, 0, 0, width, height);

    const baseUnit = Math.min(width, height);

    // 2. Trama diagonal opcional muy sutil sobre toda la foto
    if (mode === "corner_and_pattern") {
      const patternFontSize = Math.max(14, Math.round(baseUnit * 0.032));
      const stepX = patternFontSize * 9.5;
      const stepY = patternFontSize * 6.2;

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((-28 * Math.PI) / 180);
      ctx.font = `600 ${patternFontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = 4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.13)";

      const diag = Math.hypot(width, height);
      for (let y = -diag; y <= diag; y += stepY) {
        const offsetX = Math.round(y / stepY) % 2 === 0 ? 0 : stepX / 2;
        for (let x = -diag; x <= diag; x += stepX) {
          ctx.fillText(WATERMARK_HANDLE, x + offsetX, y);
        }
      }
      ctx.restore();
    }

    // 3. Cápsula principal en esquina inferior derecha: [Logo ZF] | [IG] @zona.fann
    const logo = await loadBrandLogo();
    const fontSize = Math.max(13, Math.round(baseUnit * 0.03));
    const padX = Math.round(fontSize * 0.9);
    const padY = Math.round(fontSize * 0.56);
    const gap = Math.round(fontSize * 0.55);
    const logoSize = logo ? Math.round(fontSize * 1.45) : 0;
    const igSize = Math.round(fontSize * 1.05);
    const dividerWidth = logo ? 1.5 : 0;
    const margin = Math.max(14, Math.round(baseUnit * 0.03));

    ctx.save();
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
    const textWidth = ctx.measureText(WATERMARK_HANDLE).width;

    const innerWidth =
      (logo ? logoSize + gap + dividerWidth + gap : 0) + igSize + gap * 0.7 + textWidth;
    const pillWidth = Math.round(innerWidth + padX * 2);
    const pillHeight = Math.round(Math.max(logoSize, igSize, fontSize) + padY * 2);
    const pillX = width - pillWidth - margin;
    const pillY = height - pillHeight - margin;

    // Fondo cápsula translúcida oscura (legible tanto en remera blanca como negra)
    drawRoundedRect(ctx, pillX, pillY, pillWidth, pillHeight, pillHeight / 2);
    ctx.fillStyle = "rgba(10, 10, 10, 0.58)";
    ctx.fill();
    ctx.lineWidth = Math.max(1, fontSize * 0.07);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.stroke();

    let cursorX = pillX + padX;
    const centerY = pillY + pillHeight / 2;

    if (logo) {
      ctx.drawImage(logo, cursorX, centerY - logoSize / 2, logoSize, logoSize);
      cursorX += logoSize + gap;

      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.fillRect(
        cursorX,
        centerY - igSize * 0.55,
        dividerWidth,
        igSize * 1.1
      );
      cursorX += dividerWidth + gap;
    }

    drawInstagramIcon(
      ctx,
      cursorX,
      centerY - igSize / 2,
      igSize,
      "rgba(255, 255, 255, 0.94)"
    );
    cursorX += igSize + gap * 0.7;

    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(WATERMARK_HANDLE, cursorX, centerY + 0.5);
    ctx.restore();

    // 4. Exportar WebP (fallback JPEG)
    let blob = await canvasToBlob(canvas, "image/webp", 0.86);
    let ext = "webp";
    let mime = "image/webp";

    if (!blob) {
      blob = await canvasToBlob(canvas, "image/jpeg", 0.88);
      ext = "jpg";
      mime = "image/jpeg";
    }

    if (!blob) return file;

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "producto";
    return new File([blob], `${baseName}.${ext}`, {
      type: mime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    if (cleanup) cleanup();
  }
}
