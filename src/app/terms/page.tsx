import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms governing use of the Anekanta structured dialogue platform.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      titleKey="legal.termsTitle"
      introKey="legal.termsIntro"
      sections={[
        { titleKey: "legal.termsConductTitle", bodyKey: "legal.termsConductBody" },
        { titleKey: "legal.termsContentTitle", bodyKey: "legal.termsContentBody" },
        { titleKey: "legal.termsAccountsTitle", bodyKey: "legal.termsAccountsBody" },
        { titleKey: "legal.termsChangesTitle", bodyKey: "legal.termsChangesBody" },
      ]}
    />
  );
}
