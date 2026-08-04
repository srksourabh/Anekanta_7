import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PreferencesProvider } from "@/components/providers/preferences-provider";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { fontVariablesClassName } from "@/lib/fonts";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";

export const metadata: Metadata = {
  title: "Anekanta — Structured Dialogue Platform",
  description:
    "Explore meaningful topics through seven viewpoints. Anekanta is a structured dialogue platform that goes beyond two sides.",
  applicationName: "Anekanta",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Anekanta",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#2B6B5E",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={fontVariablesClassName}>
      <body className="flex min-h-screen flex-col bg-alabaster text-charcoal transition-colors duration-300">
        <PreferencesProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <ServiceWorkerRegister />
        </PreferencesProvider>
      </body>
    </html>
  );
}
