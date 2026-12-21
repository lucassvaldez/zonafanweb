import type { CartItem } from "../types/database";

export const DEFAULT_WHATSAPP_NUMBER = "5493625189324";

export function normalizeWhatsAppNumber(raw?: string | null): string {
  const digits = (raw ?? "").replace(/\D+/g, "");
  return digits.length > 0 ? digits : DEFAULT_WHATSAPP_NUMBER;
}

export function getWhatsAppNumber(): string {
  return normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
}

/**
 * Formatea el mensaje de pedido para WhatsApp respetando el formato:
 *
 * Hola! Quiero hacer este pedido:
 *
 * • [Nombre del modelo] - Talle [X] - Color [negro/blanco]
 */
export function formatWhatsAppOrderMessage(items: readonly CartItem[]): string {
  const lines = items.map((item) => {
    const qtySuffix = item.cantidad > 1 ? ` x${item.cantidad}` : "";
    const colorText = item.colorLabel?.trim() || item.color;
    return `• ${item.nombre} - Talle ${item.talleVisible} - Color ${colorText}${qtySuffix}`;
  });

  return ["Hola! Quiero hacer este pedido:", "", ...lines].join("\n");
}

export function buildWhatsAppOrderUrl(
  items: readonly CartItem[],
  phoneNumber?: string | null
): string {
  const number = normalizeWhatsAppNumber(phoneNumber ?? getWhatsAppNumber());
  const message = formatWhatsAppOrderMessage(items);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildDirectWhatsAppUrl(phoneNumber?: string | null): string {
  const number = normalizeWhatsAppNumber(phoneNumber ?? getWhatsAppNumber());
  const message = "Hola! Quiero consultar por las prendas de Zona Fan.";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
