# Zona Fan (`@zona.fann`) — Web Catálogo

Catálogo web urbano de fútbol enfocado en **remeras oversize** y **musculosas a pedido** (River Plate, Boca Juniors y Argentina), con carrito local, validación de stock en vivo antes de enviar el pedido por WhatsApp y panel de administración protegido (`/admin`) sobre **Supabase**.

## Características principales

- **Sin login para clientes ni pasarela de pagos**: pedidos directos por WhatsApp (`+54 9 362 518-9324`).
- **Sin reseñas ni calificaciones**: estética limpia editorial con banner principal.
- **Galería multi-foto por producto**: podés subir 1 o varias fotos por modelo (ej. frente y espalda) desde `/admin`, con selector de miniaturas en la vista detalle y cambio rápido en las tarjetas.
- **Filtros rápidos**: por club (`River Plate`, `Boca Juniors`, `Argentina`), tipo de prenda (`Remera oversize`, `Musculosa`) y buscador por nombre.
- **Stock booleano por prenda base (`stock_base`)**:
  - **Remeras oversize y Musculosas**: talles `S`, `M`, `L`, `XL`, `2XL` en **negro** y **blanco**.
  - Al apagar un talle base en `/admin`, se deshabilita automáticamente en todos los productos de ese tipo y color.
- **Validación en vivo al enviar por WhatsApp**: antes de abrir `https://wa.me/...`, el carrito revalida `stock_base` y el estado `activo` de cada producto en Supabase.
- **Panel `/admin` protegido**: autenticación real con Supabase Auth (email y contraseña), cabecera `noindex` y redirección server-side + proxy.

---

## Puesta en marcha

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Supabase

1. Creá un proyecto gratuito en [Supabase](https://supabase.com/).
2. Abrí **SQL Editor → New Query**, pegá el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y ejecutalo.
   - Esto crea las tablas `public.stock_base` (con las 20 combinaciones iniciales) y `public.productos`.
   - Habilita **RLS** con lectura pública y escritura exclusiva para el usuario autenticado.
   - Crea el bucket público de Storage **`productos`** con políticas de subida solo para el admin autenticado.
3. Creá tu usuario administrador en **Authentication → Users → Add user** (email y contraseña).
4. **Muy importante**: En **Authentication → Sign In / Providers** (o *Settings*), desactivá **"Allow new users to sign up"** para que solo tu cuenta de admin pueda iniciar sesión y modificar datos o imágenes.

### 3. Variables de entorno

Copiá `.env.example` a `.env.local` y completá tus credenciales de **Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
NEXT_PUBLIC_WHATSAPP_NUMBER=5493625189324
```

> **Nota**: Si todavía no configurás `.env.local`, la app levanta igualmente en **modo vista previa local** con datos y SVGs de muestra para que puedas revisar el diseño y el flujo del carrito.

### 4. Ejecutar en desarrollo

```bash
npm run dev
```

- Catálogo público: `http://localhost:3000`
- Panel de administración: `http://localhost:3000/admin` (redirige a `/admin/login`)

### Scripts útiles

- `npm run dev` — servidor de desarrollo.
- `npm run build` — compilación de producción.
- `npm run lint` — verificación ESLint.
- `node --test scripts/verify-logic.test.mjs` — pruebas de mapeo de talles, stock y formato de mensaje de WhatsApp.
