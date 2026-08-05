type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[];
};

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function organizationSchema(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Anekanta",
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    email: "hello@anekanta.in",
    description:
      "Structured dialogue platform exploring topics through seven viewpoints.",
    sameAs: [] as string[],
  };
}

export function websiteSchema(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Anekanta",
    url: siteUrl,
    description:
      "Explore meaningful topics through seven viewpoints. A structured dialogue platform that goes beyond two sides.",
    publisher: {
      "@type": "Organization",
      name: "Anekanta",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/logo.png`,
      },
    },
  };
}

export function topicWebPageSchema(input: {
  siteUrl: string;
  slug: string;
  title: string;
  description: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const url = `${input.siteUrl}/topics/${input.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.title,
    description: input.description,
    url,
    isPartOf: {
      "@type": "WebSite",
      name: "Anekanta",
      url: input.siteUrl,
    },
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${input.siteUrl}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Topics",
          item: `${input.siteUrl}/topics`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: input.title,
          item: url,
        },
      ],
    },
  };
}
