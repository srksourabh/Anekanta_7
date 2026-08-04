import type { Metadata } from "next";
import { StatutoryPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Statutory Information — Anekanta",
  description: "Legal entity and registration details for Anekanta.",
};

export default function StatutoryInformationPage() {
  return <StatutoryPage />;
}
