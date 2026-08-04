"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  saveClosingNarrative,
  generateComprehensiveDocument,
  publishClosingArchive,
} from "@/lib/actions/closing";
import type { Citation } from "@/lib/topics/comprehensive-document";

interface ClosingWorkspaceProps {
  topicId: string;
  topicSlug: string;
  initialNarrative: string;
  initialDocumentHtml: string | null;
  citations: Citation[];
  isAiGenerated: boolean;
  isPublished: boolean;
  hasSynthesis: boolean;
  synthesisPublished: boolean;
}

export function ClosingWorkspace({
  topicId,
  topicSlug,
  initialNarrative,
  initialDocumentHtml,
  citations,
  isAiGenerated,
  isPublished,
  hasSynthesis,
  synthesisPublished,
}: ClosingWorkspaceProps) {
  const router = useRouter();
  const [narrative, setNarrative] = useState(initialNarrative);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<void>) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      try {
        await action();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-12">
      <section>
        <h2 className="font-serif text-xl text-charcoal mb-2">Your closing narrative</h2>
        <p className="text-sm text-warm-grey mb-4 max-w-[65ch]">
          After expiry this topic is private to you. Write your comments and paragraphs here.
          They feed the AI comprehensive document and sit alongside your synthesis.
        </p>
        <textarea
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
          rows={12}
          className="w-full border border-charcoal/20 bg-alabaster px-4 py-3 text-sm text-charcoal leading-relaxed focus:outline-none focus:border-teal"
          placeholder="Your reflective paragraphs on the dialogue across the seven lenses…"
          disabled={isPublished || isPending}
        />
        <button
          type="button"
          disabled={isPublished || isPending}
          onClick={() =>
            run(async () => {
              const result = await saveClosingNarrative(topicId, narrative);
              if (result.error) {
                setError(result.error);
                return;
              }
              setMessage("Narrative saved.");
            })
          }
          className="mt-4 text-xs font-medium uppercase tracking-[0.15em] border border-teal text-teal px-5 py-2.5 transition-colors duration-300 hover:bg-teal hover:text-alabaster disabled:opacity-40"
        >
          Save narrative
        </button>
      </section>

      <section>
        <h2 className="font-serif text-xl text-charcoal mb-2">Comprehensive document</h2>
        <p className="text-sm text-warm-grey mb-4 max-w-[65ch]">
          Generates a document with all seven viewpoints, your narrative, featured
          (diamond) statements, and citation footnotes linking to statements and Detail Papers.
        </p>
        <button
          type="button"
          disabled={isPublished || isPending}
          onClick={() =>
            run(async () => {
              const result = await generateComprehensiveDocument(topicId);
              if (result.error && !result.data) {
                setError(result.error);
                return;
              }
              if (result.error) {
                setMessage(result.error);
              } else {
                setMessage(
                  result.data?.is_ai_generated
                    ? "Comprehensive document generated with AI overview."
                    : "Comprehensive document saved."
                );
              }
            })
          }
          className="text-xs font-medium uppercase tracking-[0.15em] border border-teal text-teal px-5 py-2.5 transition-colors duration-300 hover:bg-teal hover:text-alabaster disabled:opacity-40"
        >
          Generate AI document
        </button>
        {isAiGenerated && (
          <p className="text-xs text-teal mt-3">Includes AI overview</p>
        )}
      </section>

      <section>
        <h2 className="font-serif text-xl text-charcoal mb-2">Sutradhar synthesis</h2>
        <p className="text-sm text-warm-grey mb-4 max-w-[65ch]">
          Your human synthesis essay remains separate from the AI comprehensive document.
          Both are required before the topic returns to the public archive.
        </p>
        <Link
          href={`/sutradhar/${topicId}/synthesis`}
          className="inline-flex text-xs font-medium uppercase tracking-[0.15em] border border-charcoal/20 text-warm-grey px-5 py-2.5 transition-colors duration-300 hover:border-charcoal hover:text-charcoal"
        >
          {hasSynthesis ? "Edit synthesis" : "Write synthesis"}
        </Link>
        {synthesisPublished && (
          <p className="text-xs text-teal mt-3">Synthesis marked published</p>
        )}
      </section>

      {initialDocumentHtml && (
        <section>
          <h2 className="font-serif text-xl text-charcoal mb-4">Document preview</h2>
          <div
            className="prose-anekanta border border-charcoal/10 p-6 text-sm text-charcoal leading-relaxed [&_h1]:font-serif [&_h1]:text-2xl [&_h2]:font-serif [&_h2]:text-lg [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:mt-6 [&_h3]:mb-2 [&_blockquote]:border-l-2 [&_blockquote]:border-teal [&_blockquote]:pl-4 [&_blockquote]:my-4 [&_a]:text-teal [&_ol]:list-decimal [&_ol]:pl-5"
            dangerouslySetInnerHTML={{ __html: initialDocumentHtml }}
          />
          {citations.length > 0 && (
            <p className="text-xs text-warm-grey mt-4">
              {citations.length} citation{citations.length === 1 ? "" : "s"} indexed
            </p>
          )}
        </section>
      )}

      <section className="border-t border-charcoal/10 pt-8">
        <h2 className="font-serif text-xl text-charcoal mb-2">Publish to public archive</h2>
        <p className="text-sm text-warm-grey mb-4 max-w-[65ch]">
          Publishes the comprehensive document and synthesis, then moves the topic to archived
          so visitors can read it again.
        </p>
        <button
          type="button"
          disabled={isPublished || isPending}
          onClick={() =>
            run(async () => {
              const result = await publishClosingArchive(topicId);
              if (result.error) {
                setError(result.error);
                return;
              }
              setMessage("Published to archive.");
              router.push(`/topics/${topicSlug}`);
            })
          }
          className="text-xs font-medium uppercase tracking-[0.15em] bg-teal text-alabaster px-5 py-2.5 transition-colors duration-300 hover:bg-charcoal disabled:opacity-40"
        >
          {isPublished ? "Already published" : "Publish archive"}
        </button>
      </section>

      {error && <p className="text-sm text-red-700">{error}</p>}
      {message && <p className="text-sm text-teal">{message}</p>}
    </div>
  );
}
