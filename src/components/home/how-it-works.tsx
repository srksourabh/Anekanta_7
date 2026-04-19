"use client";

import { usePreferences } from "@/components/providers/preferences-provider";
import { t } from "@/lib/i18n";

interface StepProps {
  title: string;
  description: string;
}

function Step({ title, description }: StepProps) {
  return (
    <div className="py-10 border-t border-charcoal/10">
      <h3 className="font-serif text-xl font-semibold text-charcoal mb-3">
        {title}
      </h3>
      <p className="text-sm leading-relaxed text-warm-grey max-w-[75ch]">
        {description}
      </p>
    </div>
  );
}

interface RoleCardProps {
  title: string;
  description: string;
}

function RoleCard({ title, description }: RoleCardProps) {
  return (
    <div className="border border-charcoal/15 p-8">
      <h3 className="font-serif text-xl font-semibold text-charcoal mb-4">
        {title}
      </h3>
      <p className="text-sm leading-relaxed text-warm-grey">
        {description}
      </p>
    </div>
  );
}

export function HowItWorks() {
  const { locale } = usePreferences();

  const steps = [
    { title: t(locale, "howItWorks.step1Title"), desc: t(locale, "howItWorks.step1Desc") },
    { title: t(locale, "howItWorks.step2Title"), desc: t(locale, "howItWorks.step2Desc") },
    { title: t(locale, "howItWorks.step3Title"), desc: t(locale, "howItWorks.step3Desc") },
    { title: t(locale, "howItWorks.step4Title"), desc: t(locale, "howItWorks.step4Desc") },
    { title: t(locale, "howItWorks.step5Title"), desc: t(locale, "howItWorks.step5Desc") },
  ];

  return (
    <section className="border-t border-charcoal/10 py-24">
      {/* Section header */}
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
        {t(locale, "howItWorks.title")}
      </p>
      <p className="mt-4 text-base leading-relaxed text-warm-grey max-w-[75ch]">
        {t(locale, "howItWorks.subtitle")}
      </p>

      {/* Steps */}
      <div className="mt-12">
        {steps.map((step) => (
          <Step key={step.title} title={step.title} description={step.desc} />
        ))}
      </div>

      {/* Roles */}
      <div className="mt-16">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-8">
          {locale === "bn" ? "ভূমিকাসমূহ" : "Roles"}
        </p>
        <div className="grid gap-8 md:grid-cols-2">
          <RoleCard
            title={t(locale, "howItWorks.sutradharTitle")}
            description={t(locale, "howItWorks.sutradharDesc")}
          />
          <RoleCard
            title={t(locale, "howItWorks.drashtaTitle")}
            description={t(locale, "howItWorks.drashtaDesc")}
          />
        </div>
      </div>

      {/* Lenses and Lifecycle */}
      <div className="mt-16 grid gap-8 md:grid-cols-2">
        <div className="border-t border-charcoal/10 pt-8">
          <h3 className="font-serif text-xl font-semibold text-charcoal mb-3">
            {t(locale, "howItWorks.lensesTitle")}
          </h3>
          <p className="text-sm leading-relaxed text-warm-grey">
            {t(locale, "howItWorks.lensesDesc")}
          </p>
        </div>
        <div className="border-t border-charcoal/10 pt-8">
          <h3 className="font-serif text-xl font-semibold text-charcoal mb-3">
            {t(locale, "howItWorks.lifecycleTitle")}
          </h3>
          <p className="text-sm leading-relaxed text-warm-grey">
            {t(locale, "howItWorks.lifecycleDesc")}
          </p>
        </div>
      </div>
    </section>
  );
}
