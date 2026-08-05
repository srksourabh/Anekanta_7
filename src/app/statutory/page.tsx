import type { Metadata } from "next";
import { StatutoryPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Statutory Information",
  description: "Legal entity and registration details for Anekanta.",
  alternates: { canonical: "/statutory" },
};

export default function StatutoryInformationPage() {
  return <StatutoryPage />;
}
