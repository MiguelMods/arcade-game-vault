// Claude Touch This: contact form rules, shared by the browser and the server
export type ContactFields = { name: string; email: string; message: string };

export type ContactField = keyof ContactFields;

export const CONTACT_LIMITS: Record<ContactField, number> = {
  name: 80,
  email: 254,
  message: 2000,
};

export type ContactError =
  | { kind: "empty"; field: ContactField }
  | { kind: "invalidEmail"; field: "email" }
  | { kind: "tooLong"; field: ContactField }
  | { kind: "sendFailed" };

export type ContactResult = { ok: true } | { ok: false; error: ContactError };

const FIELD_ORDER: ContactField[] = ["name", "email", "message"];

// Domain parts exclude the dot, so a very long input cannot make the match slow
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Returns the first error, or null when the message can be sent. */
export function validateContact(fields: ContactFields): ContactError | null {
  const emptyField = FIELD_ORDER.find((field) => !fields[field].trim());
  if (emptyField) return { kind: "empty", field: emptyField };

  if (!EMAIL_PATTERN.test(fields.email.trim())) return { kind: "invalidEmail", field: "email" };

  const longField = FIELD_ORDER.find((field) => fields[field].trim().length > CONTACT_LIMITS[field]);
  if (longField) return { kind: "tooLong", field: longField };

  return null;
}
