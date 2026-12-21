export type Club = "river" | "boca" | "argentina";

export type GarmentType = "remera" | "musculosa";

export type GarmentColor = "negro" | "blanco" | "otro";

export type ProductColorOption = "negro" | "blanco" | "ambos" | "otro";

export type ProductColorImages = Partial<Record<GarmentColor, string[]>>;

export type VisibleSize = "S" | "M" | "L" | "XL" | "2XL";

export type RealSize = "S" | "M" | "L" | "XL" | "2XL";

export interface StockBaseRow {
  id: string;
  tipo: GarmentType;
  color: GarmentColor;
  talle_real: RealSize;
  disponible: boolean;
  updated_at?: string;
}

export interface ProductoRow {
  id: string;
  nombre: string;
  club: Club;
  tipo: GarmentType;
  color: ProductColorOption;
  color_personalizado?: string | null;
  imagen_url: string;
  imagenes_urls?: string[] | null;
  imagenes_por_color?: ProductColorImages | null;
  precio: number | null;
  descripcion: string | null;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CartItem {
  key: string;
  productoId: string;
  nombre: string;
  club: Club;
  tipo: GarmentType;
  color: GarmentColor;
  colorLabel?: string;
  talleVisible: VisibleSize;
  talleReal: RealSize;
  imagenUrl: string;
  precio: number | null;
  cantidad: number;
}
