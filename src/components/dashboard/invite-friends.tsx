"use client";

import { useState } from "react";
import { InvitePoster } from "./invite-poster";

interface InviteFriendsProps {
  appUrl: string;
  userId: string;
  userName: string;
}

const SHARE_TEXT =
  "Join me on Anekanta — a structured dialogue platform where every meaningful issue is explored through multiple valid perspectives.";

export function InviteFriends({ appUrl, userId, userName }: InviteFriendsProps) {
  const shareUrl = `${appUrl.replace(/\/$/, "")}/signup?from=invite&ref=${encodeURIComponent(userId)}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(SHARE_TEXT);

  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const socialLinks = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT}\n\n${shareUrl}`)}`,
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent("Join me on Anekanta")}&body=${encodeURIComponent(`${SHARE_TEXT}\n\n${shareUrl}`)}`,
    },
  ];

  return (
    <section className="mb-16 border border-charcoal/10 p-6">
      <h2 className="font-serif text-xl text-charcoal mb-2">Invite friends</h2>
      <p className="text-sm text-warm-grey mb-6 max-w-[65ch]">
        Share Anekanta so friends can create an account and get a feel for
        structured, multi-lens dialogue. No email is sent from the platform —
        copy the link, post it, or download a poster.
      </p>

      <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-center">
        <code className="flex-1 text-xs text-charcoal bg-taupe/40 border border-charcoal/10 px-3 py-3 break-all">
          {shareUrl}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="text-xs font-medium uppercase tracking-[0.15em] text-teal border border-teal px-4 py-3 transition-colors duration-300 hover:bg-teal hover:text-alabaster shrink-0"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {socialLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium uppercase tracking-[0.15em] text-warm-grey border border-charcoal/20 px-3 py-2 transition-colors duration-300 hover:border-charcoal hover:text-charcoal"
          >
            {link.label}
          </a>
        ))}
      </div>

      <div>
        <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey mb-4">
          Share poster
        </h3>
        <InvitePoster userName={userName} shareUrl={shareUrl} />
      </div>
    </section>
  );
}
