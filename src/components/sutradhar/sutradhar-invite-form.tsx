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
  slug?: string;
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
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [topicTitle, setTopicTitle] = useState(topics[0]?.title ?? "");
  const [whyYou, setWhyYou] = useState(
    "your work demonstrates a rare capacity to bridge technological development and humanistic consequence, and your writing embodies the intellectual humility and cross-disciplinary curiosity we wish to foster."
  );
  const [senderName, setSenderName] = useState(initialSenderName);
  const [inviteToken, setInviteToken] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const signupUrl = useMemo(() => {
    const token = inviteToken || "YOUR_INVITE_TOKEN";
    const email = encodeURIComponent(recipientEmail.trim() || "invitee@example.com");
    return `${appUrl}/signup?invite=${encodeURIComponent(token)}&email=${email}`;
  }, [appUrl, inviteToken, recipientEmail]);

  const loginUrl = useMemo(() => {
    const token = inviteToken || "YOUR_INVITE_TOKEN";
    const email = encodeURIComponent(recipientEmail.trim() || "invitee@example.com");
    return `${appUrl}/login?invite=${encodeURIComponent(token)}&email=${email}`;
  }, [appUrl, inviteToken, recipientEmail]);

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
        signupUrl,
        loginUrl,
      }),
    [
      recipientName,
      recipientEmail,
      topicTitle,
      whyYou,
      senderName,
      initialSenderName,
      appUrl,
      signupUrl,
      loginUrl,
    ]
  );

  function reset() {
    setStep("compose");
    setMessage("");
    setError("");
  }

  function handlePreview() {
    setError("");
    if (
      !recipientName.trim() ||
      !recipientEmail.trim() ||
      !topicTitle.trim() ||
      !whyYou.trim() ||
      !topicId
    ) {
      setError(
        "Please fill in recipient name, email, topic (required for assignment), and the “Why you” note."
      );
      return;
    }
    const token =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    setInviteToken(token);
    const email = encodeURIComponent(recipientEmail.trim());
    const nextSignup = `${appUrl}/signup?invite=${encodeURIComponent(token)}&email=${email}`;
    const nextLogin = `${appUrl}/login?invite=${encodeURIComponent(token)}&email=${email}`;
    setSubject(buildSutradharInviteSubject(topicTitle));
    setBodyText(
      buildSutradharInviteText({
        recipientName,
        recipientEmail,
        topicTitle,
        whyYou,
        senderName: senderName || initialSenderName,
        appUrl,
        signupUrl: nextSignup,
        loginUrl: nextLogin,
      })
    );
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
        topicId: topicId || undefined,
        inviteToken: inviteToken || undefined,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      setMessage(result.data?.message ?? "Invitation sent.");
      setRecipientName("");
      setRecipientEmail("");
      setInviteToken("");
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
                sent.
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
                    value={topicId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTopicId(id);
                      const match = topics.find((t) => t.id === id);
                      if (match) setTopicTitle(match.title);
                    }}
                    className="mt-2 h-10 w-full border border-charcoal/20 bg-transparent px-2 text-sm focus:border-teal focus:outline-none"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={topicTitle}
                    onChange={(e) => {
                      setTopicTitle(e.target.value);
                      setTopicId("");
                    }}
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
                    placeholder="Or edit / type a custom topic title"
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
                Review and edit the email below, then send. The signup link automatically
                grants Sutradhar when they create an account with this email.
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
