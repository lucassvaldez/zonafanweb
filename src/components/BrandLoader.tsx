interface BrandLoaderProps {
  label?: string;
}

export function BrandLoader({ label = "Cargando..." }: BrandLoaderProps) {
  return (
    <div
      className="flex min-h-[65vh] w-full items-center justify-center"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg
          viewBox="0 0 88 88"
          className="zf-ring-rotate absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <circle
            cx="44"
            cy="44"
            r="38"
            fill="none"
            stroke="#2da6d4"
            strokeWidth="3.2"
            strokeLinecap="round"
            className="zf-ring-dash"
          />
        </svg>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/img/logo.svg"
          alt="Zona Fan"
          className="h-12 w-12 object-contain"
        />
      </div>
    </div>
  );
}
