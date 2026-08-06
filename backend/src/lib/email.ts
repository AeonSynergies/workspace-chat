import { Resend } from "resend";

let resend: Resend | undefined;

function client(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  resend ??= new Resend(apiKey);
  return resend;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  await client().emails.send({
    from: process.env.RESEND_FROM_EMAIL ?? "notifications@workspace.app",
    to,
    subject,
    html,
  });
}
