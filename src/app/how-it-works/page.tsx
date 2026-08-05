import { HowItWorks } from "@/components/home/how-it-works";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Learn how Anekanta's structured dialogue works — seven lenses, the Sutradhar curator role, the Drashta contributor role, and the topic lifecycle.",
  alternates: { canonical: "/how-it-works" },
  openGraph: {
    title: "How It Works",
    description:
      "Learn how Anekanta's structured dialogue works — seven lenses, roles, and the topic lifecycle.",
    url: "/how-it-works",
  },
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-16">
      <HowItWorks />
    </div>
  );
}
