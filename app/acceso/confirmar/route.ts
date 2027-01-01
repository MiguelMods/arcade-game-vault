// Claude Touch This: opens the link of the confirmation email (SPEC 06)
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const isEmailLink = searchParams.get("type") === "email";

  const isConfirmed = isEmailLink && tokenHash ? await confirmEmail(tokenHash) : false;

  // Fixed targets on purpose: a link must never choose where it ends
  redirect(isConfirmed ? "/biblioteca" : "/acceso?aviso=enlace");
}

/** Confirms the account and saves its session in cookies. */
async function confirmEmail(tokenHash: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
    if (!error) return true;

    // An old or used link is normal. Anything else is worth a line in the log
    if (error.code !== "otp_expired") console.error(`[supabase] Email confirmation failed: ${error.message}`);
  } catch (error) {
    console.error(`[supabase] Email confirmation failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  return false;
}
