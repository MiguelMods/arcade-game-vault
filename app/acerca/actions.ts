// Claude Touch This: emails each contact message to the team through Resend
"use server";

import { Resend } from "resend";
import { type ContactFields, type ContactResult, validateContact } from "@/lib/contact";

const FROM = "Arcade Vault <onboarding@resend.dev>";

const SEND_FAILED: ContactResult = { ok: false, error: { kind: "sendFailed" } };

// Anyone can call the action with any value, so the declared types are not trusted
const toText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** `website` is the honeypot: people never see it, so any text there comes from a bot. */
export async function sendContactMessage(input: ContactFields & { website: string }): Promise<ContactResult> {
  // Answer as a success, so the bot does not learn it was caught
  if (toText(input?.website)) return { ok: true };

  const fields: ContactFields = {
    name: toText(input?.name),
    email: toText(input?.email),
    message: toText(input?.message),
  };
  const error = validateContact(fields);
  if (error) return { ok: false, error };

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    const missing = [!apiKey && "RESEND_API_KEY", !to && "CONTACT_TO_EMAIL"].filter(Boolean);
    console.error(`[contact] Missing environment variable: ${missing.join(", ")}`);
    return SEND_FAILED;
  }

  // Created here and not at module level, so the build does not need the key
  const { error: sendError } = await new Resend(apiKey).emails.send({
    from: FROM,
    to,
    replyTo: fields.email,
    subject: `[Arcade Vault] Mensaje de ${fields.name.replace(/[\r\n]+/g, " ")}`,
    text: `Nombre: ${fields.name}\nCorreo: ${fields.email}\n\n${fields.message}`,
  });
  if (sendError) {
    console.error(`[contact] Resend rejected the email: ${sendError.name}: ${sendError.message}`);
    return SEND_FAILED;
  }

  return { ok: true };
}
