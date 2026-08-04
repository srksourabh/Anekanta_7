import type { Metadata } from "next";
import { ContactPageContent } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Contact — Anekanta",
  description: "Contact the Anekanta team.",
};

export default function ContactPage() {
  return <ContactPageContent />;
}
