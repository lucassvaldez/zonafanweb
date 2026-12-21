"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type {
  CartItem,
  GarmentColor,
  ProductoRow,
  VisibleSize,
} from "@/types/database";
import {
  getProductImagesForColor,
  getProductPricing,
  mapVisibleSizeToRealSize,
} from "@/lib/stock";

const STORAGE_KEY = "zona_fan_cart_v1";
const EMPTY_CART: CartItem[] = [];

interface AddItemInput {
  producto: ProductoRow;
  color: GarmentColor;
  talleVisible: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  isOpen: boolean;
  isHydrated: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (input: AddItemInput) => void;
  removeItem: (key: string) => void;
  removeItemsByKeys: (keys: string[]) => void;
  updateQuantity: (key: string, cantidad: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeItemKey(
  productoId: string,
  color: GarmentColor,
  talleVisible: string
): string {
  return `${productoId}__${color}__${talleVisible}`;
}

// Store externo sincronizado con localStorage para evitar setState en useEffect
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedItems: CartItem[] = EMPTY_CART;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItems;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_CART;
    return cachedItems;
  } catch {
    return cachedItems;
  }
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function writeCart(nextItems: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(nextItems);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedItems = nextItems;
  } catch {
    cachedItems = nextItems;
  }
  listeners.forEach((listener) => listener());
}

function subscribeCart(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    getServerCartSnapshot
  );
  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(({ producto, color, talleVisible }: AddItemInput) => {
    const key = makeItemKey(producto.id, color, talleVisible);
    const talleReal = producto.es_camiseta_jugador
      ? talleVisible
      : mapVisibleSizeToRealSize(producto.tipo, talleVisible as VisibleSize);
    const prev = readCartSnapshot();
    const existingIndex = prev.findIndex((item) => item.key === key);

    if (existingIndex >= 0) {
      writeCart(
        prev.map((item, idx) =>
          idx === existingIndex ? { ...item, cantidad: item.cantidad + 1 } : item
        )
      );
      return;
    }

    const pricing = getProductPricing(producto);
    const newItem: CartItem = {
      key,
      productoId: producto.id,
      nombre: producto.nombre,
      club: producto.club,
      tipo: producto.tipo,
      color,
      colorLabel:
        color === "otro"
          ? producto.color_personalizado?.trim() || "otro"
          : color,
      talleVisible,
      talleReal,
      esCamisetaJugador: Boolean(producto.es_camiseta_jugador),
      imagenUrl: getProductImagesForColor(producto, color)[0] ?? producto.imagen_url,
      precio: pricing.effectivePrice,
      precioOriginal: pricing.hasDiscount ? pricing.originalPrice : null,
      cantidad: 1,
    };
    writeCart([...prev, newItem]);
  }, []);

  const removeItem = useCallback((key: string) => {
    writeCart(readCartSnapshot().filter((item) => item.key !== key));
  }, []);

  const removeItemsByKeys = useCallback((keys: string[]) => {
    const keySet = new Set(keys);
    writeCart(readCartSnapshot().filter((item) => !keySet.has(item.key)));
  }, []);

  const updateQuantity = useCallback((key: string, cantidad: number) => {
    const prev = readCartSnapshot();
    if (cantidad <= 0) {
      writeCart(prev.filter((item) => item.key !== key));
      return;
    }
    writeCart(
      prev.map((item) => (item.key === key ? { ...item, cantidad } : item))
    );
  }, []);

  const clearCart = useCallback(() => {
    writeCart(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.cantidad, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      isOpen,
      isHydrated,
      openCart,
      closeCart,
      addItem,
      removeItem,
      removeItemsByKeys,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      totalItems,
      isOpen,
      isHydrated,
      openCart,
      closeCart,
      addItem,
      removeItem,
      removeItemsByKeys,
      updateQuantity,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart debe utilizarse dentro de un CartProvider.");
  }
  return ctx;
}
