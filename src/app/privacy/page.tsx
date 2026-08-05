import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Anekanta collects, uses, and protects personal information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      titleKey="legal.privacyTitle"
      introKey="legal.privacyIntro"
      sections={[
        { titleKey: "legal.privacyDataTitle", bodyKey: "legal.privacyDataBody" },
        { titleKey: "legal.privacyUseTitle", bodyKey: "legal.privacyUseBody" },
        { titleKey: "legal.privacyShareTitle", bodyKey: "legal.privacyShareBody" },
        { titleKey: "legal.privacyRightsTitle", bodyKey: "legal.privacyRightsBody" },
        { titleKey: "legal.privacyContactTitle", bodyKey: "legal.privacyContactBody" },
      ]}
    />
  );
}
