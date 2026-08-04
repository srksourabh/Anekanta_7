export interface SutradharInviteFields {
  recipientName: string;
  recipientEmail: string;
  topicTitle: string;
  whyYou: string;
  senderName: string;
  appUrl: string;
}

export function buildSutradharInviteSubject(topicTitle: string): string {
  return `Invitation to serve as Sutradhar for Anekanta's inquiry into ${topicTitle}`;
}

export function buildSutradharInviteText(fields: SutradharInviteFields): string {
  const {
    recipientName,
    topicTitle,
    whyYou,
    senderName,
    appUrl,
  } = fields;

  const guidelinesUrl = `${appUrl}/how-it-works`;
  const applyUrl = `${appUrl}/profile/apply-sutradhar`;
  const signupUrl = `${appUrl}/login`;

  return `Dear ${recipientName},

We are reaching out because of your demonstrated capacity to hold complexity with nuance and to navigate conversations where others see only impasse. We believe you are the ideal Sutradhar for an upcoming dialogue on our new platform, অনেকান্ত Anekanta.

Anekanta is a bilingual space dedicated to reviving an ancient antidote for a distinctly modern ailment: Perspective Blindness—the inability or unwillingness to look beyond the confines of one's own point of view. Our foundation is the ancient principle of Anekantavada (the many-sidedness of reality). We operationalize this through the framework of Saptabhangi (The Sevenfold Conditional Predication).

This is not an academic exercise. It is a tool for clearer thinking. We are launching with a critical inquiry related to: "${topicTitle}".

We would like you to serve as the Sutradhar for this topic.

The Role of the Sutradhar

The term Sutradhar refers to the one who holds the thread of the narrative. In this context, you are not a referee of comments; you are the curator and guide. Your responsibilities would include:

1. Refining the Inquiry: Editing the central question to ensure it invites the full spectrum of the Sevenfold Logic.
2. Casting the Seven Voices: Inviting individuals whose lived experience or expertise maps onto the Saptabhangi framework (e.g., an optimist, a critic, an agnostic, etc.).
3. Setting the Container: Briefing participants on the principles of engagement as outlined in the Anekanta guidelines (${guidelinesUrl}).

How the Dialogue Works (The Anekanta Heptagon)

Once the Sutradhar has set the stage, each invited voice will contribute to The Anekanta Heptagon. This is a seven-sided framework representing the totality of a single inquiry. Each author will place a single, precise statement at one of the seven nodes based on the following ancient structure:

Syād-asti: In some respects, [Topic] is good for humanity.
Syān-nāsti: In some respects, [Topic] is not good for humanity.
Syād-asti-nāsti: In some respects, [Topic] is good and not good for humanity.
Syād-avaktavya: In some respects, [Topic] is indescribable.
Syād-asti-avaktavya: In some respects, [Topic] is good and indescribable.
Syān-nāsti-avaktavya: In some respects, [Topic] is not good and indescribable.
Syād-asti-nāsti-avaktavya: In some respects, [Topic] is good, not good, and indescribable.

Each contributor may optionally provide a concise, clear write-up (linked to their node) to support their main argument.

Why You?

We are inviting you to be this Sutradhar because ${whyYou}

You can learn more about the philosophical foundation and the platform's vision at ${guidelinesUrl}.

To accept this invitation:
• Create an account (or sign in): ${signupUrl}
• Apply to become a Sutradhar: ${applyUrl}

We would be honored to have you hold the thread for this conversation.

With deep respect,

${senderName}
Curator, অনেকান্ত Anekanta
${appUrl}
`;
}

export function buildSutradharInviteHtml(fields: SutradharInviteFields): string {
  const {
    recipientName,
    topicTitle,
    whyYou,
    senderName,
    appUrl,
  } = fields;

  const guidelinesUrl = `${appUrl}/how-it-works`;
  const applyUrl = `${appUrl}/profile/apply-sutradhar`;
  const signupUrl = `${appUrl}/login`;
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

  return `<!DOCTYPE html>
<html>
<body style="font-family: Georgia, 'Times New Roman', serif; color: #1A1A1A; line-height: 1.6; max-width: 640px; margin: 0 auto; padding: 24px;">
  <p>Dear ${name},</p>

  <p>We are reaching out because of your demonstrated capacity to hold complexity with nuance and to navigate conversations where others see only impasse. We believe you are the ideal Sutradhar for an upcoming dialogue on our new platform, <strong>অনেকান্ত Anekanta</strong>.</p>

  <p>Anekanta is a bilingual space dedicated to reviving an ancient antidote for a distinctly modern ailment: <em>Perspective Blindness</em>—the inability or unwillingness to look beyond the confines of one's own point of view. Our foundation is the ancient principle of Anekantavada (the many-sidedness of reality). We operationalize this through the framework of Saptabhangi (The Sevenfold Conditional Predication).</p>

  <p>This is not an academic exercise. It is a tool for clearer thinking. We are launching with a critical inquiry related to: <strong>"${topic}"</strong>.</p>

  <p>We would like you to serve as the <strong>Sutradhar</strong> for this topic.</p>

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">The Role of the Sutradhar</h2>
  <p>The term Sutradhar refers to the one who holds the thread of the narrative. In this context, you are not a referee of comments; you are the curator and guide. Your responsibilities would include:</p>
  <ol>
    <li><strong>Refining the Inquiry:</strong> Editing the central question to ensure it invites the full spectrum of the Sevenfold Logic.</li>
    <li><strong>Casting the Seven Voices:</strong> Inviting individuals whose lived experience or expertise maps onto the Saptabhangi framework (e.g., an optimist, a critic, an agnostic, etc.).</li>
    <li><strong>Setting the Container:</strong> Briefing participants on the principles of engagement as outlined in the <a href="${guidelinesUrl}">Anekanta guidelines</a>.</li>
  </ol>

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">How the Dialogue Works (The Anekanta Heptagon)</h2>
  <p>Once the Sutradhar has set the stage, each invited voice will contribute to The Anekanta Heptagon. This is a seven-sided framework representing the totality of a single inquiry. Each author will place a single, precise statement at one of the seven nodes based on the following ancient structure:</p>
  <ul>
    <li><em>Syād-asti:</em> In some respects, [Topic] is good for humanity.</li>
    <li><em>Syān-nāsti:</em> In some respects, [Topic] is not good for humanity.</li>
    <li><em>Syād-asti-nāsti:</em> In some respects, [Topic] is good and not good for humanity.</li>
    <li><em>Syād-avaktavya:</em> In some respects, [Topic] is indescribable.</li>
    <li><em>Syād-asti-avaktavya:</em> In some respects, [Topic] is good and indescribable.</li>
    <li><em>Syān-nāsti-avaktavya:</em> In some respects, [Topic] is not good and indescribable.</li>
    <li><em>Syād-asti-nāsti-avaktavya:</em> In some respects, [Topic] is good, not good, and indescribable.</li>
  </ul>
  <p>Each contributor may optionally provide a concise, clear write-up (linked to their node) to support their main argument.</p>

  <h2 style="font-size: 1.15rem; margin-top: 2rem;">Why You?</h2>
  <p>We are inviting you to be this Sutradhar because ${why}</p>

  <p>You can learn more about the philosophical foundation and the platform's vision at the <a href="${guidelinesUrl}">Anekanta How It Works</a> page.</p>

  <p><strong>To accept this invitation:</strong></p>
  <ul>
    <li><a href="${signupUrl}">Create an account or sign in</a></li>
    <li><a href="${applyUrl}">Become a Sutradhar — apply here</a></li>
  </ul>

  <p>We would be honored to have you hold the thread for this conversation.</p>

  <p>With deep respect,</p>
  <p>
    ${sender}<br/>
    Curator, অনেকান্ত Anekanta<br/>
    <a href="${appUrl}">${escape(appUrl)}</a>
  </p>
</body>
</html>`;
}
