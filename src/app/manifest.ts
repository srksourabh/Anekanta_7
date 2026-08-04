import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Anekanta — Structured Dialogue Platform",
    short_name: "Anekanta",
    description:
      "Explore meaningful topics through seven viewpoints. Anekanta is a structured dialogue platform that goes beyond two sides.",
    start_url: "/",
    display: "standalone",
    background_color: "#F9F8F6",
    theme_color: "#2B6B5E",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
