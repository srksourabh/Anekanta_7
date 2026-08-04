export interface Citation {
  key: string;
  label: string;
  statementId?: string;
  writingId?: string;
  url?: string;
  featured?: boolean;
}

export interface ClosingSourcePayload {
  lenses: { id: number; name: string }[];
  statements: {
    id: string;
    lensTypeId: number;
    shortText: string;
    isFeatured: boolean;
    authorName: string;
    authorId: string;
    writing: {
      id: string;
      title: string;
      authorId: string;
      url: string;
    } | null;
  }[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function narrativeToHtml(narrative: string): string {
  return narrative
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
    .join("\n");
}

export function buildCitationIndex(
  source: ClosingSourcePayload,
  topicSlug: string
): Citation[] {
  const citations: Citation[] = [];
  let statementIndex = 0;
  let writingIndex = 0;

  for (const statement of source.statements) {
    statementIndex += 1;
    const key = `S${statementIndex}`;
    citations.push({
      key,
      label: `${statement.authorName}: ${statement.shortText.slice(0, 120)}${statement.shortText.length > 120 ? "…" : ""}`,
      statementId: statement.id,
      url: `/topics/${topicSlug}#statement-${statement.id}`,
      featured: statement.isFeatured,
    });

    if (statement.writing) {
      writingIndex += 1;
      citations.push({
        key: `W${writingIndex}`,
        label: `Detail Paper — ${statement.writing.title}`,
        statementId: statement.id,
        writingId: statement.writing.id,
        url: statement.writing.url,
        featured: statement.isFeatured,
      });
    }
  }

  return citations;
}

export function buildComprehensiveDocument(input: {
  title: string;
  centralQuestion: string;
  description?: string | null;
  framingNote: string | null;
  closingNarrative: string;
  source: ClosingSourcePayload;
  citations: Citation[];
  aiOverview: string | null;
}): string {
  const citationByStatement = new Map<string, string>();
  const writingKeyByStatement = new Map<string, string>();

  for (const c of input.citations) {
    if (c.statementId && c.key.startsWith("S")) {
      citationByStatement.set(c.statementId, c.key);
    }
    if (c.statementId && c.key.startsWith("W")) {
      writingKeyByStatement.set(c.statementId, c.key);
    }
  }

  const featured = input.source.statements.filter((s) => s.isFeatured);

  const featuredHtml =
    featured.length === 0
      ? "<p><em>No featured statements were marked for this topic.</em></p>"
      : featured
          .map((s) => {
            const sKey = citationByStatement.get(s.id);
            const wKey = writingKeyByStatement.get(s.id);
            const refs = [sKey, wKey].filter(Boolean).map((k) => `[${k}]`).join(" ");
            return `<blockquote><p>${escapeHtml(s.shortText)} ${refs}</p><footer>${escapeHtml(s.authorName)}</footer></blockquote>`;
          })
          .join("\n");

  const lensSections = input.source.lenses
    .map((lens) => {
      const stmts = input.source.statements.filter((s) => s.lensTypeId === lens.id);
      const body =
        stmts.length === 0
          ? "<p><em>No statements in this lens.</em></p>"
          : stmts
              .map((s) => {
                const sKey = citationByStatement.get(s.id);
                const wKey = writingKeyByStatement.get(s.id);
                const refs = [sKey, wKey].filter(Boolean).map((k) => `[${k}]`).join(" ");
                const featuredMark = s.isFeatured ? " <strong>(featured)</strong>" : "";
                return `<p><strong>${escapeHtml(s.authorName)}</strong>${featuredMark}: ${escapeHtml(s.shortText)} ${refs}</p>`;
              })
              .join("\n");

      return `<h3>${escapeHtml(lens.name)}</h3>\n${body}`;
    })
    .join("\n");

  const footnotes = input.citations
    .map((c) => {
      const link = c.url
        ? ` <a href="${escapeHtml(c.url)}">${escapeHtml(c.url)}</a>`
        : "";
      const diamond = c.featured ? " ★" : "";
      return `<li id="cite-${escapeHtml(c.key)}"><strong>[${escapeHtml(c.key)}]</strong>${diamond} ${escapeHtml(c.label)}${link}</li>`;
    })
    .join("\n");

  const aiBlock = input.aiOverview
    ? `<!--AI_OVERVIEW_SLOT-->${input.aiOverview}<!--/AI_OVERVIEW_SLOT-->`
    : `<!--AI_OVERVIEW_SLOT--><p><em>AI overview unavailable — structured compilation retained.</em></p><!--/AI_OVERVIEW_SLOT-->`;

  return [
    `<article class="comprehensive-document">`,
    `<h1>${escapeHtml(input.title)}</h1>`,
    `<p class="central-question"><strong>Central question:</strong> ${escapeHtml(input.centralQuestion)}</p>`,
    input.description
      ? `<section><h2>Topic description</h2><p>${escapeHtml(input.description)}</p></section>`
      : "",
    input.framingNote
      ? `<section><h2>Topic synthesis</h2><p>${escapeHtml(input.framingNote)}</p></section>`
      : "",
    `<section><h2>Sutradhar narrative</h2>${narrativeToHtml(input.closingNarrative)}</section>`,
    `<section><h2>AI overview</h2>${aiBlock}</section>`,
    `<section><h2>Featured (diamond)</h2>${featuredHtml}</section>`,
    `<section><h2>Seven viewpoints</h2>${lensSections}</section>`,
    `<section><h2>Citations</h2><ol>${footnotes}</ol></section>`,
    `</article>`,
  ]
    .filter(Boolean)
    .join("\n");
}
