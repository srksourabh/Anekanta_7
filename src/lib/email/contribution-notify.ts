import { sendEmail } from "@/lib/email/send";

export interface ContributionNotifyFields {
  sutradharEmail: string;
  sutradharName: string;
  contributorName: string;
  topicTitle: string;
  topicSlug: string;
  lensName: string;
  shortText: string;
  appUrl: string;
}

export function buildContributionNotifySubject(topicTitle: string): string {
  return `New contribution on "${topicTitle}" — Anekanta`;
}

export function buildContributionNotifyText(fields: ContributionNotifyFields): string {
  const curateUrl = `${fields.appUrl}/sutradhar/dashboard`;
  const topicUrl = `${fields.appUrl}/topics/${fields.topicSlug}`;

  return `Dear ${fields.sutradharName},

${fields.contributorName} posted a new contribution on your topic "${fields.topicTitle}".

Lens: ${fields.lensName}
Short note: ${fields.shortText}

View the topic: ${topicUrl}
Open your Sutradhar dashboard: ${curateUrl}

— Anekanta
${fields.appUrl}
`;
}

export function buildContributionNotifyHtml(fields: ContributionNotifyFields): string {
  const curateUrl = `${fields.appUrl}/sutradhar/dashboard`;
  const topicUrl = `${fields.appUrl}/topics/${fields.topicSlug}`;
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  return `<!DOCTYPE html>
<html><body style="font-family: Georgia, serif; color: #1A1A1A; line-height: 1.6; max-width: 640px; margin: 0 auto; padding: 24px;">
  <p>Dear ${escape(fields.sutradharName)},</p>
  <p><strong>${escape(fields.contributorName)}</strong> posted a new contribution on your topic <strong>"${escape(fields.topicTitle)}"</strong>.</p>
  <p><strong>Lens:</strong> ${escape(fields.lensName)}<br/>
  <strong>Short note:</strong> ${escape(fields.shortText)}</p>
  <p><a href="${escape(topicUrl)}">View the topic</a> · <a href="${escape(curateUrl)}">Sutradhar dashboard</a></p>
  <p>— Anekanta<br/><a href="${escape(fields.appUrl)}">${escape(fields.appUrl)}</a></p>
</body></html>`;
}

export async function notifySutradharOfContribution(
  fields: ContributionNotifyFields
): Promise<void> {
  try {
    await sendEmail({
      to: fields.sutradharEmail,
      subject: buildContributionNotifySubject(fields.topicTitle),
      text: buildContributionNotifyText(fields),
      html: buildContributionNotifyHtml(fields),
    });
  } catch {
    // Notification failure must not block the contribution
  }
}
