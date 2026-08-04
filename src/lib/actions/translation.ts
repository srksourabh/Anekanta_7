"use server";

import { createClient } from "@/lib/supabase/server";

const CHUNK_SIZE = 4500;

function chunkHtml(html: string): string[] {
  if (html.length <= CHUNK_SIZE) return [html];

  const chunks: string[] = [];
  const parts = html.split(/(<\/p>|<\/h2>|<\/h3>|<\/blockquote>|<\/li>)/i);
  let current = "";

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i] ?? "";
    if (current.length + part.length > CHUNK_SIZE && current) {
      chunks.push(current);
      current = part;
    } else {
      current += part;
    }
  }

  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [html];
}

async function translateViaGoogle(
  text: string,
  from: "en" | "bn",
  to: "en" | "bn"
): Promise<{ translated: string; error?: string }> {
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!apiKey) {
    return {
      translated: "",
      error:
        "Translation is not configured. Set GOOGLE_TRANSLATE_API_KEY to enable EN↔BN translation.",
    };
  }

  const chunks = chunkHtml(text);
  const translatedChunks: string[] = [];

  for (const chunk of chunks) {
    const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: chunk,
        source: from,
        target: to,
        format: "html",
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      return {
        translated: "",
        error: `Translation API error (${response.status}): ${detail.slice(0, 200)}`,
      };
    }

    const json = (await response.json()) as {
      data?: { translations?: { translatedText: string }[] };
    };

    const translatedText = json.data?.translations?.[0]?.translatedText;
    if (!translatedText) {
      return { translated: "", error: "Translation API returned an empty result." };
    }

    translatedChunks.push(translatedText);
  }

  return { translated: translatedChunks.join("") };
}

// ---------------------------------------------------------------------------
// translateText
// ---------------------------------------------------------------------------

export async function translateText(
  text: string,
  from: "en" | "bn",
  to: "en" | "bn"
): Promise<{ translated: string; error?: string }> {
  if (from === to) {
    return { translated: text };
  }

  if (!text.trim()) {
    return { translated: "" };
  }

  return translateViaGoogle(text, from, to);
}

// ---------------------------------------------------------------------------
// saveTranslationEdit
// ---------------------------------------------------------------------------

export async function saveTranslationEdit(
  statementId: string,
  translatedText: string
): Promise<{ data: { id: string } | null; error: string | null }> {
  const supabase = await createClient();

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return { data: null, error: "You must be signed in to save a translation." };
  }

  if (!statementId || !translatedText.trim()) {
    return { data: null, error: "Statement ID and translated text are required." };
  }

  const { data: stmt, error: stmtError } = await supabase
    .from("statements")
    .select("id, author_id")
    .eq("id", statementId)
    .single();

  if (stmtError || !stmt) {
    return { data: null, error: "Statement not found." };
  }

  if (stmt.author_id !== userData.user.id) {
    return { data: null, error: "You can only edit the translation of your own statement." };
  }

  const { data: updated, error: updateError } = await supabase
    .from("statements")
    .update({
      translated_text: translatedText.trim(),
      is_auto_translated: false,
    })
    .eq("id", statementId)
    .select("id")
    .single();

  if (updateError || !updated) {
    return { data: null, error: updateError?.message ?? "Failed to save translation." };
  }

  return { data: { id: updated.id as string }, error: null };
}
