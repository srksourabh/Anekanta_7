import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Anekanta — Structured Dialogue Platform";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(145deg, #F9F8F6 0%, #E8E4DC 55%, #D4E5E1 100%)",
          color: "#1A1A1A",
          fontFamily: "Georgia, 'Times New Roman', serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: 28,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#2B6B5E",
            fontFamily: "system-ui, sans-serif",
            fontWeight: 600,
          }}
        >
          Anekanta
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: 900 }}>
          <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 700 }}>
            Structured dialogue across seven viewpoints
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#5C5C5C",
              fontFamily: "system-ui, sans-serif",
              maxWidth: 760,
            }}
          >
            Explore meaningful topics beyond two sides — with clarity, context, and
            multiple valid perspectives.
          </div>
        </div>
        <div
          style={{
            fontSize: 22,
            color: "#2B6B5E",
            fontFamily: "system-ui, sans-serif",
            letterSpacing: "0.04em",
          }}
        >
          www.anekanta.org
        </div>
      </div>
    ),
    { ...size }
  );
}
