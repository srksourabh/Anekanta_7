import nodemailer from "nodemailer";

/** From address: EMAIL_FROM, then RESEND_FROM_EMAIL, then default. */
export function getEmailFrom(): string {
  return (
    process.env.EMAIL_FROM ??
    process.env.RESEND_FROM_EMAIL ??
    "Anekanta <noreply@anekanta.org>"
  );
}

function getSmtpConfig() {
  const user = process.env.BREVO_SMTP_USER ?? process.env.SMTP_USER;
  const pass = process.env.BREVO_SMTP_PASS ?? process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST ?? "smtp-relay.brevo.com";
  const port = Number(process.env.SMTP_PORT ?? 587);

  return { user, pass, host, port };
}

export function isEmailConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return Boolean(user && pass);
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail(
  options: SendEmailOptions
): Promise<{ messageId: string | null }> {
  const { user, pass, host, port } = getSmtpConfig();
  if (!user || !pass) {
    throw new Error(
      "Email is not configured. Set BREVO_SMTP_USER and BREVO_SMTP_PASS in the environment."
    );
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from: getEmailFrom(),
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    replyTo: options.replyTo,
  });

  return { messageId: info.messageId ?? null };
}
