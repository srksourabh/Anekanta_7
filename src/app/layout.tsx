import type { Metadata } from "next";
import "./globals.css";
import { PreferencesProvider } from "@/components/providers/preferences-provider";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { fontVariablesClassName } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Anekanta — Structured Dialogue Platform",
  description:
    "Explore meaningful topics through seven viewpoints. Anekanta is a structured dialogue platform that goes beyond two sides.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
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
        </PreferencesProvider>
      </body>
    </html>
  );
}
