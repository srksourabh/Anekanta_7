"use server";

import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// translateText
//
// MVP placeholder — returns the original text unchanged.
// Swap the body of this function for a Google Cloud Translation API call
// when the integration is ready (the signature and return type stay the same).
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

  // TODO: Replace this block with Google Cloud Translation API call.
  // Example integration point:
  //   const response = await translationClient.translate(text, { from, to });
  //   return { translated: response.translatedText };
  //
  // For now, return the original text so the rest of the system works end-to-end.
  return {
    translated: text,
    error: "Auto-translation is not yet connected. The original text is shown as a placeholder.",
  };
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

  // Verify the caller owns the statement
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
