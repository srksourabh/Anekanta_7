import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSutradhar } from "@/lib/types/roles";
import { getLensTypes } from "@/lib/actions/topics";
import { getModerationLog } from "@/lib/actions/moderation";
import { CurateStatement, ModerationLog } from "./curate-panel";
import { sectionsFromJson } from "@/lib/writings/detail-paper-sections";
import type { GlobalRole, StatementStatus } from "@/lib/types/roles";
import type { LensType } from "@/lib/types/lenses";
import type { Metadata } from "next";

interface PageProps {
  params: Promise<{ topicId: string }>;
}

export const metadata: Metadata = {
  title: "Curate Topic — Anekanta",
};

interface StatementRow {
  id: string;
  lens_type_id: number;
  short_text: string;
  is_featured: boolean;
  status: StatementStatus;
  author_id: string;
  profiles: { id: string; name: string } | { id: string; name: string }[] | null;
}

export default async function CuratePage({ params }: PageProps) {
  const { topicId } = await params;

  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  // Verify caller role
  const { data: profile } = await supabase
    .from("profiles")
    .select("global_role")
    .eq("id", userData.user.id)
    .single();

  if (!profile || !isSutradhar(profile.global_role as GlobalRole)) {
    redirect("/");
  }

  // Fetch the topic
  const { data: topic, error: topicError } = await supabase
    .from("topics")
    .select("id, title, central_question, status, sutradhar_id")
    .eq("id", topicId)
    .single();

  if (topicError || !topic) {
    notFound();
  }

  // Non-admin sutradhar can only curate their own topic
  const isAdmin = profile.global_role === "admin";
  if (!isAdmin && topic.sutradhar_id !== userData.user.id) {
    redirect("/sutradhar/dashboard");
  }

  // Fetch all lens types
  const lensResult = await getLensTypes();
  const allLenses: LensType[] = lensResult.data ?? [];

  // Fetch ALL statements for this topic (all statuses) with author profiles
  const { data: statementRows, error: stmtError } = await supabase
    .from("statements")
    .select(
      `id, lens_type_id, short_text, is_featured, status, author_id,
       profiles!statements_author_id_fkey ( id, name )`
    )
    .eq("topic_id", topicId)
    .neq("status", "deleted")
    .order("created_at", { ascending: true });

  if (stmtError) {
    return (
      <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
        <p className="text-warm-grey">Could not load statements. Please try again.</p>
      </main>
    );
  }

  const statements = (statementRows ?? []) as StatementRow[];

  const statementIds = statements.map((s) => s.id);
  const writingByStatement = new Map<
    string,
    { id: string; title: string; sections_json: unknown }
  >();

  if (statementIds.length > 0) {
    const { data: links } = await supabase
      .from("statement_writing_links")
      .select("statement_id, writing_id, drashta_writings(id, title, sections_json)")
      .in("statement_id", statementIds);

    for (const link of links ?? []) {
      const writing = Array.isArray(link.drashta_writings)
        ? link.drashta_writings[0]
        : link.drashta_writings;
      if (writing) {
        writingByStatement.set(link.statement_id as string, {
          id: writing.id as string,
          title: writing.title as string,
          sections_json: writing.sections_json,
        });
      }
    }
  }

  // Group statements by lens id
  const byLens = new Map<number, StatementRow[]>();
  for (const stmt of statements) {
    const existing = byLens.get(stmt.lens_type_id) ?? [];
    byLens.set(stmt.lens_type_id, [...existing, stmt]);
  }

  // Fetch moderation log
  const modLogResult = await getModerationLog(topicId);
  const modEvents = modLogResult.data ?? [];

  return (
    <main className="max-w-[1280px] mx-auto px-6 md:px-12 py-16">
      <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-6">
        Sutradhar / Curate
      </span>

      <h1 className="font-serif text-3xl font-normal text-charcoal mb-2">
        {topic.title}
      </h1>
      <p className="text-warm-grey text-base mb-12 max-w-[65ch]">
        {topic.central_question}
      </p>

      {statements.length === 0 && (
        <p className="text-warm-grey mb-16">No statements submitted yet.</p>
      )}

      {/* Statements grouped by lens */}
      <div className="mb-16">
        {allLenses.map((lens) => {
          const lensStatements = byLens.get(lens.id) ?? [];
          if (lensStatements.length === 0) return null;

          return (
            <section key={lens.id} className="mb-10">
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4 border-b border-charcoal/10 pb-3">
                {lens.name_en} ({lensStatements.length})
              </h2>

              <div className="flex flex-col gap-3">
                {lensStatements.map((stmt) => {
                  const profileData = Array.isArray(stmt.profiles)
                    ? stmt.profiles[0]
                    : stmt.profiles;

                  const authorName = profileData?.name ?? "Unknown";
                  const linkedWriting = writingByStatement.get(stmt.id);

                  return (
                    <CurateStatement
                      key={stmt.id}
                      statementId={stmt.id}
                      authorName={authorName}
                      shortText={stmt.short_text}
                      lensName={lens.name_en}
                      currentLensId={stmt.lens_type_id}
                      isFeatured={stmt.is_featured}
                      status={stmt.status}
                      allLenses={allLenses}
                      writingId={linkedWriting?.id ?? null}
                      writingTitle={linkedWriting?.title ?? null}
                      writingSections={
                        linkedWriting?.sections_json
                          ? sectionsFromJson(linkedWriting.sections_json)
                          : null
                      }
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Moderation log */}
      <section className="border-t border-charcoal/10 pt-10">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-6">
          Moderation Log
        </h2>
        <ModerationLog events={modEvents} />
      </section>
    </main>
  );
}
