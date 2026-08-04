export interface DrashtaInviteFields {
  recipientName: string;
  recipientEmail: string;
  topicTitle: string;
  whyYou: string;
  senderName: string;
  appUrl: string;
  topicSlug?: string;
  suggestedLens?: string;
}

export function buildDrashtaInviteSubject(topicTitle: string): string {
  return `Invitation to contribute as Drashta on Anekanta's inquiry into ${topicTitle}`;
}

export function buildDrashtaInviteText(fields: DrashtaInviteFields): string {
  const {
    recipientName,
    topicTitle,
    whyYou,
    senderName,
    appUrl,
    topicSlug,
    suggestedLens,
  } = fields;

  const guidelinesUrl = `${appUrl}/how-it-works`;
  const signupUrl = `${appUrl}/login`;
  const contributeUrl = topicSlug
    ? `${appUrl}/topics/${topicSlug}/contribute`
    : `${appUrl}/topics`;
  const topicUrl = topicSlug ? `${appUrl}/topics/${topicSlug}` : `${appUrl}/topics`;
  const lensNote = suggestedLens?.trim()
    ? `\nWe particularly invite you to consider placing your voice in the lens: "${suggestedLens.trim()}". You may choose another of the seven if that better fits your perspective.\n`
    : "";

  return `Dear ${recipientName},

We are reaching out because of the clarity and integrity of your thinking — and because this inquiry needs your particular vantage point. We would like to invite you to contribute as a Drashta on our platform, অনেকান্ত Anekanta.

Anekanta is a bilingual space dedicated to reviving an ancient antidote for a distinctly modern ailment: Perspective Blindness—the inability or unwillingness to look beyond the confines of one's own point of view. Our foundation is the ancient principle of Anekantavada (the many-sidedness of reality). We operationalize this through the framework of Saptabhangi (The Sevenfold Conditional Predication).

This is not a debate forum and not a comment thread. It is a structured space for clearer thinking. The inquiry we are curating is: "${topicTitle}".

We would like you to serve as a Drashta for this topic.

The Role of the Drashta

The term Drashta refers to the one who sees. In this context, you are not asked to argue against others or to win a side. You are invited to place one careful statement — and optionally a longer Detail Paper — from a single chosen lens among seven. Your contribution becomes one facet of a fuller map of the question.

As a Drashta you would:
1. Read the topic framing and the Anekanta guidelines (${guidelinesUrl}).
2. Choose one of the seven lenses that best fits how you see the question.
3. Offer a short statement from that lens (and, if you wish, a linked Detail Paper).
4. Allow the Sutradhar to curate placement and featuring so the heptagon remains legible.

How the Dialogue Works (The Anekanta Heptagon)

Each invited voice contributes to The Anekanta Heptagon — a seven-sided framework representing the totality of a single inquiry. Each author places a single, precise statement at one of the seven lenses:

In some respects, I agree…
In some respects, I disagree…
In some respects, I agree and disagree…
In some respects, this is complex…
In some respects, I agree and this is complex…
In some respects, I disagree and this is complex…
In some respects, I agree, disagree, and this is complex…

One lens per topic per Drashta. Your statement may be refined while the topic is active; the Sutradhar may feature exceptional contributions and gently relocate misplaced ones.
${lensNote}
Why You?

We are inviting you to be a Drashta on this topic because ${whyYou}

You can learn more about the philosophical foundation and the platform's vision at ${guidelinesUrl}.

To accept this invitation:
• Create an account (or sign in): ${signupUrl}
• Open the topic: ${topicUrl}
• Contribute your lens: ${contributeUrl}

We would be honored to have your perspective join this heptagon.

With deep respect,

${senderName}
Sutradhar, অনেকান্ত Anekanta
${appUrl}
`;
}

export function buildDrashtaInviteHtml(fields: DrashtaInviteFields): string {
  const {
    recipientName,
    topicTitle,
    whyYou,
    senderName,
    appUrl,
    topicSlug,
    suggestedLens,
  } = fields;

  const guidelinesUrl = `${appUrl}/how-it-works`;
  const signupUrl = `${appUrl}/login`;
  const contributeUrl = topicSlug
    ? `${appUrl}/topics/${topicSlug}/contribute`
    : `${appUrl}/topics`;
  const topicUrl = topicSlug ? `${appUrl}/topics/${topicSlug}` : `${appUrl}/topics`;

  const escape = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const name = escape(recipientName);
  const topic = escape(topicTitle);
  const why = escape(whyYou);
  const sender = escape(senderName);
  const lens = suggestedLens?.trim() ? escape(suggestedLens.trim()) : "";

  return `<!DOCTYPE html>
<html>
<body style="font-family: Georgia, 'Times New Roman', serif; color: #1A1A1A; line-height: 1.6; max-width: 640px; margin: 0 auto; padding: 24px;">
  <p>Dear ${name},</p>

  <p>We are reaching out because of the clarity and integrity of your thinking — and because this inquiry needs your particular vantage point. We would like to invite you to contribute as a <strong>Drashta</strong> on our platform, <strong>অনেকান্ত Anekanta</strong>.</p>

  <p>Anekanta is a bilingual space dedicated to reviving an ancient antidote for a distinctly modern ailment: <em>Perspective Blindness</em>—the inability or unwillingness to look beyond the confines of one's own point of view. Our foundation is the ancient principle of Anekantavada (the many-sidedness of reality). We operationalize this through the framework of Saptabhangi (The Sevenfold Conditional Predication).</p>

  <p>This is not a debate forum and not a comment thread. It is a structured space for clearer thinking. The inquiry we are curating is: <strong>"${topic}"</strong>.</p>

  <p>We would like you to serve as a <strong>Drashta</strong> for this topic.</p>

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">The Role of the Drashta</h2>
  <p>The term Drashta refers to the one who sees. In this context, you are not asked to argue against others or to win a side. You are invited to place one careful statement — and optionally a longer Detail Paper — from a single chosen lens among seven. Your contribution becomes one facet of a fuller map of the question.</p>
  <p>As a Drashta you would:</p>
  <ol>
    <li>Read the topic framing and the <a href="${guidelinesUrl}">Anekanta guidelines</a>.</li>
    <li>Choose one of the seven lenses that best fits how you see the question.</li>
    <li>Offer a short statement from that lens (and, if you wish, a linked Detail Paper).</li>
    <li>Allow the Sutradhar to curate placement and featuring so the heptagon remains legible.</li>
  </ol>

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">How the Dialogue Works (The Anekanta Heptagon)</h2>
  <p>Each invited voice contributes to The Anekanta Heptagon — a seven-sided framework representing the totality of a single inquiry. Each author places a single, precise statement at one of the seven lenses:</p>
  <ul>
    <li>In some respects, I agree…</li>
    <li>In some respects, I disagree…</li>
    <li>In some respects, I agree and disagree…</li>
    <li>In some respects, this is complex…</li>
    <li>In some respects, I agree and this is complex…</li>
    <li>In some respects, I disagree and this is complex…</li>
    <li>In some respects, I agree, disagree, and this is complex…</li>
  </ul>
  <p>One lens per topic per Drashta. Your statement may be refined while the topic is active; the Sutradhar may feature exceptional contributions and gently relocate misplaced ones.</p>
  ${
    lens
      ? `<p>We particularly invite you to consider placing your voice in the lens: <strong>"${lens}"</strong>. You may choose another of the seven if that better fits your perspective.</p>`
      : ""
  }

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">Why You?</h2>
  <p>We are inviting you to be a Drashta on this topic because ${why}</p>

  <p>You can learn more about the philosophical foundation and the platform's vision at the <a href="${guidelinesUrl}">Anekanta How It Works</a> page.</p>

  <p><strong>To accept this invitation:</strong></p>
  <ul>
    <li><a href="${signupUrl}">Create an account or sign in</a></li>
    <li><a href="${topicUrl}">Open the topic</a></li>
    <li><a href="${contributeUrl}">Contribute your lens</a></li>
  </ul>

  <p>We would be honored to have your perspective join this heptagon.</p>

  <p>With deep respect,</p>
  <p>
    ${sender}<br/>
    Sutradhar, অনেকান্ত Anekanta<br/>
    <a href="${appUrl}">${escape(appUrl)}</a>
  </p>
</body>
</html>`;
}
