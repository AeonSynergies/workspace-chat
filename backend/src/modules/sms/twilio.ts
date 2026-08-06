import twilio from "twilio";

let client: ReturnType<typeof twilio> | undefined;

function getClient(): ReturnType<typeof twilio> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Twilio credentials are not configured");
  client ??= twilio(sid, token);
  return client;
}

export async function sendSms(to: string, body: string): Promise<{ sid: string }> {
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!from) throw new Error("TWILIO_FROM_NUMBER is not configured");
  const message = await getClient().messages.create({ to, from, body });
  return { sid: message.sid };
}
