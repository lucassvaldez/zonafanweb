import { ImageResponse } from "next/og";

export const alt = "Zona Fan (@zona.fann) — Indumentaria urbana de fútbol";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#0a0a0a",
          backgroundImage:
            "radial-gradient(circle at 82% 50%, rgba(45, 166, 212, 0.24) 0%, rgba(10, 10, 10, 0) 58%)",
          padding: "68px 76px",
          color: "#ffffff",
          position: "relative",
        }}
      >
        {/* Columna izquierda: copy editorial */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            height: "100%",
            width: "700px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              borderRadius: "9999px",
              border: "1px solid rgba(45, 166, 212, 0.5)",
              backgroundColor: "rgba(45, 166, 212, 0.14)",
              padding: "10px 22px",
              fontSize: 22,
              fontWeight: 600,
              color: "#7cd4f5",
            }}
          >
            @zona.fann
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "22px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: 64,
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: "-0.03em",
                color: "#ffffff",
              }}
            >
              <span>Vestí y llevá tus</span>
              <span>colores a todos lados</span>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 25,
                lineHeight: 1.4,
                color: "#d4d4d8",
              }}
            >
              Remeras oversize, musculosas y camisetas · River Plate, Boca
              Juniors y Argentina · Envíos a todo el país
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: 24,
              fontWeight: 600,
              color: "#2da6d4",
            }}
          >
            <span>www.zonafan.com.ar</span>
          </div>
        </div>

        {/* Columna derecha: Logo ZF exacto */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "340px",
            height: "340px",
            borderRadius: "48px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            backgroundColor: "rgba(255, 255, 255, 0.03)",
          }}
        >
          <svg
            width="230"
            height="230"
            viewBox="0 0 1080 1080"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fill="#2DA6D4"
              d="M105.6,164.1v232.8c42.8-42.6,89.4-89.4,136.1-136.1c0-42.8,0-62.1,0-106c43.9-2.7,87.7-4.8,131.8-6.4c0,24.7,0,60.1,0,84.2c-87.7,86.7-177.9,176-267.9,265.2c0,21.8,0,43.4,0,64l403.2,514.2c0-246.1,0-445.6,0-689.2c-43,42.8-86.9,87.1-135.7,135.7c0,63.2,0,87.3,0,164c-40.9-53-77.9-101.2-116.2-150.7c86-85.4,170.2-169,251.9-250.2c0-43.4,0-91.9,0-140.3c0-47.2,0-94.2,0-135.9c-134.5,1-268.7,8.3-403.2,18.7L105.6,164.1L105.6,164.1z"
            />
            <path
              fill="#2DA6D4"
              d="M707.3,148.3c44.7,1.7,89.2,3.7,133.6,6.4c0,33,0,72.3,0,102.9c46.1,0,89.6,0,133,0c0-30.6,0-62.1,0-93.7c0-45.9,0-92.3,0-135.9C840.5,17.5,706.3,10.3,572.4,9.2c0,45.1,0,90.4,0,135.9c0,305.9,0,623.5,0,930.7c47-60.7,90.4-115.1,135.1-172.9c0-145.9-0.2-286.8-0.2-437.1c90,0,177.9,0,267.1,0c0-46.3,0-90,0-136.3c-89.2,0-177.1,0-266.3,0C708.1,273.4,707.3,202.5,707.3,148.3z"
            />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
