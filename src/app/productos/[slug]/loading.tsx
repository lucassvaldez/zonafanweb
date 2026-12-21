export default function ProductDetailLoading() {
  return (
    <div
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      aria-busy="true"
      aria-label="Cargando producto"
    >
      {/* Breadcrumb skeleton */}
      <div className="mb-6 flex items-center gap-2">
        <div className="h-3.5 w-16 animate-pulse rounded-full bg-neutral-200/80" />
        <div className="h-3 w-2 rounded bg-neutral-200/60" />
        <div className="h-3.5 w-20 animate-pulse rounded-full bg-neutral-200/70" />
        <div className="h-3 w-2 rounded bg-neutral-200/60" />
        <div className="h-3.5 w-32 animate-pulse rounded-full bg-neutral-200/70" />
      </div>

      {/* Layout 2 columnas */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Columna izquierda: Imagen + miniaturas */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/5] w-full animate-pulse rounded-3xl bg-neutral-100 sm:aspect-square lg:aspect-[4/5]" />
          <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-neutral-100"
              />
            ))}
          </div>
        </div>

        {/* Columna derecha: Detalles y selectores */}
        <div className="flex flex-col lg:col-span-5">
          {/* Pills club + tipo */}
          <div className="flex items-center gap-2">
            <div className="h-7 w-28 animate-pulse rounded-full bg-neutral-200/80" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-neutral-100" />
          </div>

          {/* Título y precio */}
          <div className="mt-4 h-9 w-4/5 animate-pulse rounded-2xl bg-neutral-200/80" />
          <div className="mt-2.5 h-8 w-36 animate-pulse rounded-2xl bg-neutral-200/70" />

          {/* Barra informativa */}
          <div className="mt-5 h-10 w-full animate-pulse rounded-full bg-neutral-100" />

          {/* Selector de color */}
          <div className="mt-7">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="h-3.5 w-20 animate-pulse rounded-full bg-neutral-200/70" />
              <div className="h-3.5 w-12 animate-pulse rounded-full bg-neutral-200/70" />
            </div>
            <div className="flex gap-2.5">
              <div className="h-11 w-28 animate-pulse rounded-full bg-neutral-200/80" />
              <div className="h-11 w-28 animate-pulse rounded-full bg-neutral-100" />
            </div>
          </div>

          {/* Selector de talle */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="h-3.5 w-28 animate-pulse rounded-full bg-neutral-200/70" />
              <div className="h-3.5 w-24 animate-pulse rounded-full bg-neutral-200/70" />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-11 animate-pulse rounded-full bg-neutral-100"
                />
              ))}
            </div>
          </div>

          {/* CTA principal */}
          <div className="mt-7 h-12 w-full animate-pulse rounded-full bg-neutral-200/90" />

          {/* Acordeones */}
          <div className="mt-6 space-y-3">
            <div className="h-24 w-full animate-pulse rounded-2xl border border-neutral-200/60 bg-neutral-100/70" />
            <div className="h-28 w-full animate-pulse rounded-2xl border border-neutral-200/60 bg-neutral-100/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
