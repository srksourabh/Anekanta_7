"use client";

import { useMemo, useState, useTransition } from "react";
import {
  buildSutradharInviteSubject,
  buildSutradharInviteText,
} from "@/lib/email/sutradhar-invitation";
import { sendSutradharInvitation } from "@/lib/actions/admin";

export interface InviteTopicOption {
  id: string;
  title: string;
  status: string;
}

interface SutradharInviteFormProps {
  senderName: string;
  topics: InviteTopicOption[];
  appUrl: string;
}

type Step = "compose" | "preview";

export function SutradharInviteForm({
  senderName: initialSenderName,
  topics,
  appUrl,
}: SutradharInviteFormProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("compose");
  const [isPending, startTransition] = useTransition();

  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [topicTitle, setTopicTitle] = useState(topics[0]?.title ?? "");
  const [whyYou, setWhyYou] = useState(
    "your work demonstrates a rare capacity to bridge technological development and humanistic consequence, and your writing embodies the intellectual humility and cross-disciplinary curiosity we wish to foster."
  );
  const [senderName, setSenderName] = useState(initialSenderName);
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const draftSubject = useMemo(
    () => buildSutradharInviteSubject(topicTitle || "[Topic]"),
    [topicTitle]
  );

  const draftBody = useMemo(
    () =>
      buildSutradharInviteText({
        recipientName: recipientName || "[Name]",
        recipientEmail,
        topicTitle: topicTitle || "[Topic]",
        whyYou:
          whyYou ||
          "[INSERT 1-2 SENTENCES about why this person is the right Sutradhar.]",
        senderName: senderName || initialSenderName,
        appUrl,
      }),
    [
      recipientName,
      recipientEmail,
      topicTitle,
      whyYou,
      senderName,
      initialSenderName,
      appUrl,
    ]
  );

  function reset() {
    setStep("compose");
    setMessage("");
    setError("");
  }

  function handlePreview() {
    setError("");
    if (!recipientName.trim() || !recipientEmail.trim() || !topicTitle.trim() || !whyYou.trim()) {
      setError("Please fill in recipient name, email, topic, and the “Why you” note.");
      return;
    }
    setSubject(draftSubject);
    setBodyText(draftBody);
    setStep("preview");
  }

  function handleSend() {
    setError("");
    setMessage("");
    startTransition(async () => {
      const result = await sendSutradharInvitation({
        recipientEmail,
        recipientName,
        topicTitle,
        whyYou,
        senderName,
        subject,
        bodyText,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.data?.message ?? "Invitation sent.");
      setRecipientName("");
      setRecipientEmail("");
      setStep("compose");
      setOpen(false);
    });
  }

  return (
    <div className="border-t border-charcoal/10 pt-4">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (open) reset();
        }}
        className="cursor-pointer text-xs font-medium uppercase tracking-[0.2em] text-teal transition-colors duration-300 hover:text-charcoal"
      >
        {open ? "Cancel invitation" : "Invite Sutradhar"}
      </button>

      {message && !open && (
        <p className="mt-2 text-sm text-teal">{message}</p>
      )}

      {open && (
        <div className="mt-6 space-y-6">
          {step === "compose" && (
            <>
              <p className="text-sm text-warm-grey max-w-[65ch]">
                Compose an invitation. You will review the full email draft before it is
                sent via Resend.
              </p>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                    Recipient name
                  </span>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="mt-2 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                    placeholder="Full name"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                    Recipient email
                  </span>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    className="mt-2 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                    placeholder="name@example.com"
                  />
                </label>
              </div>

              <label className="block max-w-[65ch]">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                  Topic
                </span>
                {topics.length > 0 ? (
                  <select
                    value={topicTitle}
                    onChange={(e) => setTopicTitle(e.target.value)}
                    className="mt-2 h-10 w-full border border-charcoal/20 bg-transparent px-2 text-sm focus:border-teal focus:outline-none"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.title}>
                        {t.title} ({t.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={topicTitle}
                    onChange={(e) => setTopicTitle(e.target.value)}
                    className="mt-2 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                    placeholder="e.g. AI & The Human Future"
                  />
                )}
                {topics.length > 0 && (
                  <input
                    type="text"
                    value={topicTitle}
                    onChange={(e) => setTopicTitle(e.target.value)}
                    className="mt-3 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                    placeholder="Or type a custom topic title"
                  />
                )}
              </label>

              <label className="block max-w-[65ch]">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                  Why you (1–2 sentences)
                </span>
                <textarea
                  value={whyYou}
                  onChange={(e) => setWhyYou(e.target.value)}
                  rows={3}
                  className="mt-2 w-full border border-charcoal/20 bg-transparent p-3 text-sm leading-relaxed focus:border-teal focus:outline-none"
                />
              </label>

              <label className="block max-w-[65ch]">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                  Sender name (shown in signature)
                </span>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-2 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                />
              </label>

              {error && <p className="text-sm text-red-700">{error}</p>}

              <button
                type="button"
                onClick={handlePreview}
                className="h-10 cursor-pointer bg-charcoal px-6 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal"
              >
                Review draft
              </button>
            </>
          )}

          {step === "preview" && (
            <>
              <p className="text-sm text-warm-grey">
                Review and edit the email below, then send. Links to Become a Sutradhar and
                sign-in are included automatically.
              </p>

              <label className="block">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                  Subject
                </span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-2 h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey">
                  Email body
                </span>
                <textarea
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  rows={22}
                  className="mt-2 w-full border border-charcoal/20 bg-transparent p-4 font-serif text-sm leading-relaxed focus:border-teal focus:outline-none"
                />
              </label>

              {error && <p className="text-sm text-red-700">{error}</p>}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={isPending}
                  className="h-10 cursor-pointer bg-charcoal px-6 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal disabled:opacity-50"
                >
                  {isPending ? "Sending…" : "Send invitation"}
                </button>
                <button
                  type="button"
                  onClick={() => setStep("compose")}
                  disabled={isPending}
                  className="h-10 cursor-pointer border border-charcoal px-6 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-taupe disabled:opacity-50"
                >
                  Back to edit
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
