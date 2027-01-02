// Claude Touch This: account rules and Spanish error texts (SPEC 06)
export type AuthField = "playerName" | "email" | "password";

export type SignInFields = { email: string; password: string };
export type SignUpFields = SignInFields & { playerName: string };

export type AuthErrorKind =
  | "invalidName"
  | "nameTaken"
  | "invalidEmail"
  | "emailTaken"
  | "emptyPassword"
  | "weakPassword"
  | "longPassword"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "tooManyAttempts"
  | "failed";

/** One message per field, so the form can show each one next to its input. */
export type FieldErrors = Partial<Record<AuthField, AuthErrorKind>>;

export const AUTH_MESSAGES: Record<AuthErrorKind, string> = {
  invalidName: "Usa de 3 a 10 letras sin acentos, números o guion bajo.",
  nameTaken: "Ese nombre ya está en uso.",
  invalidEmail: "Escribe un correo válido.",
  emailTaken: "Ese correo ya tiene cuenta. Inicia sesión.",
  emptyPassword: "Escribe tu contraseña.",
  weakPassword: "Usa al menos 8 caracteres, con minúscula, mayúscula, número y símbolo.",
  longPassword: "La contraseña es demasiado larga.",
  invalidCredentials: "Correo o contraseña incorrectos.",
  emailNotConfirmed: "Falta confirmar tu correo.",
  tooManyAttempts: "Demasiados intentos. Espera un momento.",
  failed: "No se pudo completar. Intenta de nuevo.",
};

export const MAX_NAME_LENGTH = 10;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72;

// Claude Touch This: same rule as "Password requirements" in the Supabase dashboard. Accents and ñ do not count
const PASSWORD_PATTERNS = [/[a-z]/, /[A-Z]/, /[0-9]/, /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/];

// Same rule as the check in the profiles table
const NAME_PATTERN = /^[A-Z0-9_]{3,10}$/;

// Domain parts exclude the dot, so a very long input cannot make the match slow
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function normalizePlayerName(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeEmail(value: string): string {
  return value.trim();
}

function isValidEmail(value: string): boolean {
  const email = normalizeEmail(value);
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email);
}

/** Only checks that there is a password: the server decides if it is right. */
export function validateSignIn(fields: SignInFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidEmail(fields.email)) errors.email = "invalidEmail";
  if (!fields.password) errors.password = "emptyPassword";
  return errors;
}

/** Returns an empty object when the account can be requested. */
export function validateSignUp(fields: SignUpFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!NAME_PATTERN.test(normalizePlayerName(fields.playerName)))
    errors.playerName = "invalidName";
  if (!isValidEmail(fields.email)) errors.email = "invalidEmail";

  // Measured in bytes: one accented letter or emoji takes more than one
  const passwordBytes = new TextEncoder().encode(fields.password).length;
  const hasEveryKind = PASSWORD_PATTERNS.every((pattern) => pattern.test(fields.password));
  if (passwordBytes > MAX_PASSWORD_BYTES) errors.password = "longPassword";
  else if (passwordBytes < MIN_PASSWORD_BYTES || !hasEveryKind) errors.password = "weakPassword";

  return errors;
}

/** Turns a Supabase Auth error code into one of ours. */
export function toAuthErrorKind(code: string | undefined): AuthErrorKind {
  switch (code) {
    case "invalid_credentials":
      return "invalidCredentials";
    case "user_already_exists":
    case "email_exists":
      return "emailTaken";
    case "weak_password":
      return "weakPassword";
    case "email_not_confirmed":
      return "emailNotConfirmed";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "tooManyAttempts";
    default:
      return "failed";
  }
}
