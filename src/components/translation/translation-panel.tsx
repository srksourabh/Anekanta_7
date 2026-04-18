"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface TranslationPanelProps {
  originalText: string;
  translatedText: string | null;
  sourceLanguage: "en" | "bn";
  isAutoTranslated: boolean;
  isEditable: boolean;
  onEditTranslation?: (text: string) => void;
}

export function TranslationPanel({
  originalText,
  translatedText,
  sourceLanguage,
  isAutoTranslated,
  isEditable,
  onEditTranslation,
}: TranslationPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(translatedText ?? "");

  const targetLanguage = sourceLanguage === "en" ? "bn" : "en";
  const sourceLabel = sourceLanguage === "en" ? "English" : "Bengali";
  const targetLabel = targetLanguage === "en" ? "English" : "Bengali";

  function handleSave() {
    if (onEditTranslation) {
      onEditTranslation(editValue);
    }
    setIsEditing(false);
  }

  function handleCancel() {
    setEditValue(translatedText ?? "");
    setIsEditing(false);
  }

  return (
    <div className="border-t border-charcoal/15 pt-8 mt-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        {/* Original */}
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey block mb-3">
            Original — {sourceLabel}
          </span>
          <p className="text-base text-charcoal leading-relaxed">{originalText}</p>
        </div>

        {/* Translation */}
        <div>
          <div className="flex items-baseline justify-between mb-3">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
              Translation — {targetLabel}
            </span>
            {isAutoTranslated && (
              <span className="text-xs text-warm-grey italic ml-4">Auto-translated</span>
            )}
          </div>

          {isEditing ? (
            <div className="flex flex-col gap-4">
              <Textarea
                id="translation-edit"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={4}
                placeholder={`Enter ${targetLabel} translation…`}
              />
              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={!editValue.trim()}
                >
                  Save Translation
                </Button>
                <Button type="button" variant="secondary" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div>
              {translatedText ? (
                <p className="text-base text-charcoal leading-relaxed">{translatedText}</p>
              ) : (
                <p className="text-base text-warm-grey/60 italic">No translation available.</p>
              )}

              {isEditable && !isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditValue(translatedText ?? "");
                    setIsEditing(true);
                  }}
                  className="mt-3 text-xs font-medium uppercase tracking-[0.2em] text-teal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2"
                >
                  {translatedText ? "Edit Translation" : "Add Translation"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
