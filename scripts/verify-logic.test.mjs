import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

const projectRoot = process.cwd();

function loadTsModule(relativePath, mocks = {}) {
  const fullPath = path.join(projectRoot, relativePath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const mod = { exports: {} };
  const context = {
    module: mod,
    exports: mod.exports,
    require: (id) => {
      if (id in mocks) return mocks[id];
      throw new Error(`Unexpected require: ${id}`);
    },
    process: { env: {} },
    Intl,
    encodeURIComponent,
  };

  vm.runInNewContext(outputText, context, { filename: fullPath });
  return mod.exports;
}

const stock = loadTsModule("src/lib/stock.ts");
const slug = loadTsModule("src/lib/slug.ts");
const whatsapp = loadTsModule("src/lib/whatsapp.ts", {
  "./stock": stock,
});

function createBaseStock() {
  return [
    { id: "1", tipo: "remera", color: "negro", talle_real: "S", disponible: true },
    { id: "2", tipo: "remera", color: "negro", talle_real: "M", disponible: true },
    { id: "3", tipo: "remera", color: "negro", talle_real: "L", disponible: true },
    { id: "4", tipo: "remera", color: "negro", talle_real: "XL", disponible: true },
    { id: "5", tipo: "remera", color: "negro", talle_real: "2XL", disponible: false },
    { id: "6", tipo: "remera", color: "blanco", talle_real: "S", disponible: true },
    { id: "7", tipo: "remera", color: "blanco", talle_real: "M", disponible: true },
    { id: "8", tipo: "remera", color: "blanco", talle_real: "L", disponible: true },
    { id: "9", tipo: "remera", color: "blanco", talle_real: "XL", disponible: true },
    { id: "10", tipo: "remera", color: "blanco", talle_real: "2XL", disponible: true },
    { id: "11", tipo: "musculosa", color: "negro", talle_real: "S", disponible: false },
    { id: "12", tipo: "musculosa", color: "negro", talle_real: "M", disponible: true },
    { id: "13", tipo: "musculosa", color: "negro", talle_real: "L", disponible: true },
    { id: "14", tipo: "musculosa", color: "negro", talle_real: "XL", disponible: true },
    { id: "15", tipo: "musculosa", color: "negro", talle_real: "2XL", disponible: true },
    { id: "16", tipo: "musculosa", color: "blanco", talle_real: "S", disponible: true },
    { id: "17", tipo: "musculosa", color: "blanco", talle_real: "M", disponible: true },
    { id: "18", tipo: "musculosa", color: "blanco", talle_real: "L", disponible: true },
    { id: "19", tipo: "musculosa", color: "blanco", talle_real: "XL", disponible: true },
    { id: "20", tipo: "musculosa", color: "blanco", talle_real: "2XL", disponible: false },
  ];
}

test("mapeo de talles visibles a talle real base (S a 2XL en ambos tipos)", () => {
  assert.deepEqual(Array.from(stock.getVisibleSizesForType("remera")), ["S", "M", "L", "XL", "2XL"]);
  assert.deepEqual(Array.from(stock.getVisibleSizesForType("musculosa")), ["S", "M", "L", "XL", "2XL"]);

  for (const tipo of ["remera", "musculosa"]) {
    for (const size of ["S", "M", "L", "XL", "2XL"]) {
      assert.equal(stock.mapVisibleSizeToRealSize(tipo, size), size);
    }
  }
});

test("apagar un talle base deshabilita automáticamente las prendas correspondientes", () => {
  const rows = createBaseStock();

  // Remera negra 2XL apagada, L encendida, blanca 2XL encendida
  assert.equal(stock.isVariantInStock(rows, "remera", "negro", "2XL"), false);
  assert.equal(stock.isVariantInStock(rows, "remera", "negro", "L"), true);
  assert.equal(stock.isVariantInStock(rows, "remera", "blanco", "2XL"), true);

  // Musculosa negra S apagada, M..2XL activos; blanca 2XL apagada, S..XL activos
  assert.equal(stock.isVariantInStock(rows, "musculosa", "negro", "S"), false);
  assert.equal(stock.isVariantInStock(rows, "musculosa", "negro", "M"), true);
  assert.equal(stock.isVariantInStock(rows, "musculosa", "negro", "2XL"), true);
  assert.equal(stock.isVariantInStock(rows, "musculosa", "blanco", "S"), true);
  assert.equal(stock.isVariantInStock(rows, "musculosa", "blanco", "2XL"), false);
});

test("normalización de número de WhatsApp", () => {
  assert.equal(whatsapp.normalizeWhatsAppNumber("++5493625189324"), "5493625189324");
  assert.equal(whatsapp.normalizeWhatsAppNumber("+54 9 362 518-9324"), "5493625189324");
  assert.equal(whatsapp.normalizeWhatsAppNumber(""), "5493625189324");
});

test("formato exacto del mensaje y URL de WhatsApp", () => {
  const items = [
    {
      key: "p1__negro__L",
      productoId: "p1",
      nombre: "Remera Oversize Banda 1901",
      club: "river",
      tipo: "remera",
      color: "negro",
      talleVisible: "L",
      talleReal: "L",
      imagenUrl: "/demo/river-remera-negra.svg",
      precio: null,
      cantidad: 1,
    },
    {
      key: "p2__blanco__M",
      productoId: "p2",
      nombre: "Musculosa Núñez Street",
      club: "river",
      tipo: "musculosa",
      color: "blanco",
      talleVisible: "M",
      talleReal: "M",
      imagenUrl: "/demo/river-musculosa-blanca.svg",
      precio: null,
      cantidad: 1,
    },
    {
      key: "p3__negro__XL",
      productoId: "p3",
      nombre: "Musculosa Xeneize Gold",
      club: "boca",
      tipo: "musculosa",
      color: "negro",
      talleVisible: "XL",
      talleReal: "XL",
      imagenUrl: "/demo/boca-musculosa-negra.svg",
      precio: null,
      cantidad: 2,
    },
  ];

  const expectedMessage = [
    "Hola! Quiero hacer este pedido:",
    "",
    "• Remera Oversize Banda 1901 - Talle L - Color negro",
    "• Musculosa Núñez Street - Talle M - Color blanco",
    "• Musculosa Xeneize Gold - Talle XL - Color negro x2",
  ].join("\n");

  const actualMessage = whatsapp.formatWhatsAppOrderMessage(items);
  assert.equal(actualMessage, expectedMessage);

  const url = whatsapp.buildWhatsAppOrderUrl(items, "++5493625189324");
  assert.equal(
    url,
    `https://wa.me/5493625189324?text=${encodeURIComponent(expectedMessage)}`
  );
});

test("getProductImages resuelve portada única, galería frente/espalda y deduplicación", () => {
  assert.deepEqual(
    Array.from(stock.getProductImages({ imagen_url: "https://cdn/frente.jpg", imagenes_urls: null })),
    ["https://cdn/frente.jpg"]
  );
  assert.deepEqual(
    Array.from(
      stock.getProductImages({
        imagen_url: "https://cdn/frente.jpg",
        imagenes_urls: ["https://cdn/frente.jpg", "https://cdn/espalda.jpg", "https://cdn/frente.jpg"],
      })
    ),
    ["https://cdn/frente.jpg", "https://cdn/espalda.jpg"]
  );
  assert.deepEqual(
    Array.from(
      stock.getProductImages({
        imagen_url: "https://cdn/portada.jpg",
        imagenes_urls: ["https://cdn/espalda.jpg"],
      })
    ),
    ["https://cdn/portada.jpg", "https://cdn/espalda.jpg"]
  );
});

test("getProductImagesForColor devuelve las fotos según blanco o negro y hace fallback limpio", () => {
  const producto = {
    imagen_url: "https://cdn/negra-frente.jpg",
    imagenes_urls: ["https://cdn/negra-frente.jpg", "https://cdn/blanca-frente.jpg"],
    imagenes_por_color: {
      negro: ["https://cdn/negra-frente.jpg", "https://cdn/negra-espalda.jpg"],
      blanco: ["https://cdn/blanca-frente.jpg"],
    },
  };

  assert.deepEqual(
    Array.from(stock.getProductImagesForColor(producto, "negro")),
    ["https://cdn/negra-frente.jpg", "https://cdn/negra-espalda.jpg"]
  );
  assert.deepEqual(
    Array.from(stock.getProductImagesForColor(producto, "blanco")),
    ["https://cdn/blanca-frente.jpg"]
  );

  // Producto antiguo sin imagenes_por_color cae a imagenes_urls
  const legacy = {
    imagen_url: "https://cdn/legacy.jpg",
    imagenes_urls: ["https://cdn/legacy.jpg"],
    imagenes_por_color: {},
  };
  assert.deepEqual(
    Array.from(stock.getProductImagesForColor(legacy, "blanco")),
    ["https://cdn/legacy.jpg"]
  );
});

test("getAvailableColorsForProduct deshabilita automáticamente el color sin fotos cargadas", () => {
  assert.deepEqual(
    Array.from(
      stock.getAvailableColorsForProduct("ambos", {
        negro: ["https://cdn/negra.jpg"],
      })
    ),
    ["negro"]
  );
  assert.deepEqual(
    Array.from(
      stock.getAvailableColorsForProduct("ambos", {
        blanco: ["https://cdn/blanca.jpg"],
      })
    ),
    ["blanco"]
  );
  assert.deepEqual(
    Array.from(
      stock.getAvailableColorsForProduct("ambos", {
        negro: ["https://cdn/negra.jpg"],
        blanco: ["https://cdn/blanca.jpg"],
      })
    ),
    ["negro", "blanco"]
  );
  // Fallback legacy cuando imagenes_por_color está vacío
  assert.deepEqual(
    Array.from(stock.getAvailableColorsForProduct("ambos", {})),
    ["negro", "blanco"]
  );
  assert.deepEqual(
    Array.from(stock.getAvailableColorsForProduct("negro", {})),
    ["negro"]
  );
  assert.deepEqual(
    Array.from(
      stock.getAvailableColorsForProduct("otro", {
        otro: ["https://cdn/camiseta.jpg"],
      })
    ),
    ["otro"]
  );
});

test("soporte de 'otro' color con nombre personalizado en UI y WhatsApp", () => {
  assert.equal(stock.getColorDisplayLabel("otro", "Titular"), "Titular");
  assert.equal(stock.getColorDisplayLabel("otro", "  "), "Otro color");
  assert.equal(stock.getColorDisplayLabel("negro", "Ignorado"), "Negro");

  const msg = whatsapp.formatWhatsAppOrderMessage([
    {
      key: "c1__otro__L",
      productoId: "c1",
      nombre: "Camiseta Boca 2026",
      club: "boca",
      tipo: "remera",
      color: "otro",
      colorLabel: "Titular",
      talleVisible: "L",
      talleReal: "L",
      imagenUrl: "https://cdn/camiseta.jpg",
      precio: null,
      cantidad: 1,
    },
  ]);

  assert.equal(
    msg,
    "Hola! Quiero hacer este pedido:\n\n• Camiseta Boca 2026 - Talle L - Color Titular"
  );
});

test("normalizeCustomSizes normaliza, deduplica y valida medidas", () => {
  const raw = [
    { talle: " m ", ancho: "52,5", alto: 72 },
    { talle: "M", ancho: 99, alto: 99 }, // duplicado
    { talle: "", ancho: 50, alto: 70 }, // vacío
    { talle: "xl", ancho: "", alto: "76" },
    { talle: "2xl", ancho: -5, alto: "abc" },
    null,
  ];

  const normalized = JSON.parse(JSON.stringify(stock.normalizeCustomSizes(raw)));
  assert.deepEqual(normalized, [
    { talle: "M", ancho: 52.5, alto: 72 },
    { talle: "XL", ancho: null, alto: 76 },
    { talle: "2XL", ancho: null, alto: null },
  ]);

  assert.deepEqual(Array.from(stock.normalizeCustomSizes(null)), []);
});

test("camiseta versión jugador ignora stock_base y usa solo talles personalizados", () => {
  const emptyOrDisabledStock = createBaseStock().map((row) => ({
    ...row,
    disponible: false,
  }));

  const camiseta = {
    tipo: "remera",
    es_camiseta_jugador: true,
    talles_personalizados: [
      { talle: "M", ancho: 52, alto: 72 },
      { talle: "L", ancho: 55, alto: null },
    ],
  };

  assert.deepEqual(Array.from(stock.getProductSizes(camiseta)), ["M", "L"]);
  assert.equal(stock.isProductVariantInStock(emptyOrDisabledStock, camiseta, "otro", "M"), true);
  assert.equal(stock.isProductVariantInStock(emptyOrDisabledStock, camiseta, "otro", "L"), true);
  assert.equal(stock.isProductVariantInStock(emptyOrDisabledStock, camiseta, "otro", "XL"), false);
  assert.equal(stock.hasAnyStockForProductColor(emptyOrDisabledStock, camiseta, "otro"), true);

  const sinTalles = {
    tipo: "remera",
    es_camiseta_jugador: true,
    talles_personalizados: [],
  };
  assert.equal(stock.hasAnyStockForProductColor(createBaseStock(), sinTalles, "otro"), false);

  assert.equal(stock.getProductTypeLabel(camiseta), "Camiseta versión jugador");
  assert.equal(stock.getProductTypeLabel({ tipo: "remera", es_camiseta_jugador: false }), "Remera oversize");

  assert.equal(
    stock.formatMeasurementsSummary(stock.getProductSizeMeasurements(camiseta, "M")),
    "52 × 72 cm"
  );
  assert.equal(
    stock.formatMeasurementsSummary(stock.getProductSizeMeasurements(camiseta, "L")),
    "Ancho 55 cm"
  );
  assert.equal(
    stock.formatMeasurementsSummary(stock.getProductSizeMeasurements(camiseta, "XL")),
    null
  );
  assert.equal(
    stock.formatMeasurementsSummary(
      stock.getProductSizeMeasurements({ es_camiseta_jugador: false, talles_personalizados: [] }, "S")
    ),
    "53 × 70 cm"
  );
});

test("slugifyProductName limpia tildes, ñ, símbolos y espacios", () => {
  assert.equal(slug.slugifyProductName("Capitán Otamendi"), "capitan-otamendi");
  assert.equal(slug.slugifyProductName("Musculosa Núñez Street!"), "musculosa-nunez-street");
  assert.equal(slug.slugifyProductName("  Remera   1901 / 2026  "), "remera-1901-2026");
  assert.equal(slug.slugifyProductName("!!!"), "producto");
});

test("buildUniqueSlug resuelve colisiones con sufijos numéricos", () => {
  assert.equal(slug.buildUniqueSlug("Capitán Otamendi", []), "capitan-otamendi");
  assert.equal(
    slug.buildUniqueSlug("Capitán Otamendi", ["capitan-otamendi"]),
    "capitan-otamendi-2"
  );
  assert.equal(
    slug.buildUniqueSlug("Capitán Otamendi", [
      "CAPITAN-OTAMENDI",
      "capitan-otamendi-2",
    ]),
    "capitan-otamendi-3"
  );
});

test("getProductPath e isUuid funcionan correctamente", () => {
  assert.equal(
    slug.getProductPath({
      id: "a976c39a-7c43-494b-aee5-9b4a4147b704",
      slug: "capitan-otamendi",
    }),
    "/productos/capitan-otamendi"
  );
  assert.equal(
    slug.getProductPath({
      id: "a976c39a-7c43-494b-aee5-9b4a4147b704",
      slug: "",
    }),
    "/productos/a976c39a-7c43-494b-aee5-9b4a4147b704"
  );
  assert.equal(slug.isUuid("a976c39a-7c43-494b-aee5-9b4a4147b704"), true);
  assert.equal(slug.isUuid("capitan-otamendi"), false);
});

test("buildProductSlug agrega tipo (remera/musculosa/camiseta) y color (b/n/bn/otro)", () => {
  assert.equal(
    slug.buildProductSlug({
      nombre: "Capitán Otamendi",
      tipo: "remera",
      hasNegro: true,
      hasBlanco: false,
    }),
    "remera-capitan-otamendi-n"
  );
  assert.equal(
    slug.buildProductSlug({
      nombre: "Capitán Otamendi",
      tipo: "musculosa",
      hasNegro: true,
      hasBlanco: false,
    }),
    "musculosa-capitan-otamendi-n"
  );
  assert.equal(
    slug.buildProductSlug({
      nombre: "Identidad Xeneize",
      tipo: "remera",
      hasNegro: false,
      hasBlanco: true,
    }),
    "remera-identidad-xeneize-b"
  );
  assert.equal(
    slug.buildProductSlug({
      nombre: "Boca Origen",
      tipo: "remera",
      hasNegro: true,
      hasBlanco: true,
    }),
    "remera-boca-origen-bn"
  );
  assert.equal(
    slug.buildProductSlug({
      nombre: "Camiseta Argentina Suplente Versión Jugador 26/27",
      tipo: "remera",
      esCamisetaJugador: true,
      hasOtro: true,
      colorPersonalizado: "Azul",
    }),
    "camiseta-argentina-suplente-version-jugador-26-27-azul"
  );
  assert.equal(
    slug.buildProductSlug({
      nombre: "Musculosa Versión Jugador T. 2026/2027",
      tipo: "musculosa",
      esCamisetaJugador: true,
      hasOtro: true,
      colorPersonalizado: "Rojo",
    }),
    "musculosa-version-jugador-t-2026-2027-rojo"
  );
});

test("getProductPricing calcula descuentos válidos, redondeo y casos sin descuento", () => {
  const withDiscount = JSON.parse(
    JSON.stringify(
      stock.getProductPricing({ precio: 25000, precio_descuento: 20000 })
    )
  );
  assert.deepEqual(withDiscount, {
    originalPrice: 25000,
    effectivePrice: 20000,
    discountPrice: 20000,
    discountPercent: 20,
    hasDiscount: true,
  });

  // Clamping mínimo 1% y máximo 99%
  assert.equal(
    stock.getProductPricing({ precio: 100000, precio_descuento: 99900 })
      .discountPercent,
    1
  );
  assert.equal(
    stock.getProductPricing({ precio: 100000, precio_descuento: 100 })
      .discountPercent,
    99
  );

  // Sin descuento o descuento inválido (>= original o sin original)
  assert.equal(
    stock.getProductPricing({ precio: 22000, precio_descuento: null }).hasDiscount,
    false
  );
  assert.equal(
    stock.getProductPricing({ precio: 22000, precio_descuento: 22000 }).hasDiscount,
    false
  );
  assert.equal(
    stock.getProductPricing({ precio: 22000, precio_descuento: 25000 }).hasDiscount,
    false
  );
  assert.equal(
    stock.getProductPricing({ precio: null, precio_descuento: 15000 }).effectivePrice,
    null
  );
});
