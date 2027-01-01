// Claude Touch This: Supabase connection values, shared by both clients
export type SupabaseConfig = { url: string; publishableKey: string };

/** Throws an error that names every missing variable. */
export function getSupabaseConfig(): SupabaseConfig {
  // Full names on purpose: Next.js does not inline computed ones in the browser
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ].filter(Boolean);
    throw new Error(`Missing environment variable: ${missing.join(", ")}`);
  }

  return { url, publishableKey };
}
