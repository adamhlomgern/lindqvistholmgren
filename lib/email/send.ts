import { getSmtpTransport } from "@/lib/email/client";
import { renderBrandedEmailHtml } from "@/lib/email/template";

type SendBrandedEmailOptions = {
  to: string;
  subject: string;
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footerHtml?: string;
  preheader?: string;
  signature?: boolean;
  // Textversion för mejlprogram som inte visar HTML (hjälper även mot spamfilter).
  text?: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

export async function sendBrandedEmail({
  to,
  subject,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footerHtml,
  preheader,
  signature,
  text,
  replyTo,
  attachments,
}: SendBrandedEmailOptions) {
  const transport = getSmtpTransport();
  await transport.sendMail({
    from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    replyTo,
    text,
    html: renderBrandedEmailHtml({ heading, bodyHtml, ctaLabel, ctaUrl, footerHtml, preheader, signature }),
    attachments,
  });
}

// Vanligt, personligt mejl utan mall och knappar (t.ex. första kontakten i
// Utskick). Ser ut som ett mejl skrivet för hand, vilket både läses och
// går igenom spamfilter bättre än ett nyhetsbrev.
export async function sendPlainEmail({
  to,
  subject,
  text,
  fromName,
  replyTo,
  attachments,
}: {
  to: string;
  subject: string;
  text: string;
  fromName: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
}) {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = text
    .trim()
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 14px">${esc(para).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, "<br>")}</p>`)
    .join("");
  await getSmtpTransport().sendMail({
    from: `"${fromName.replace(/"/g, "")}" <${process.env.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    replyTo: replyTo ?? process.env.SMTP_FROM_EMAIL,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#1a1a1a">${html}</div>`,
    attachments,
  });
}
