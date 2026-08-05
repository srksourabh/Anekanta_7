import type { Metadata } from "next";
import { ContactPageContent } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the Anekanta team at hello@anekanta.in.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactPageContent />;
}
