// Claude Touch This: checks that the app can read from Supabase
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

const TIMEOUT_MS = 5000;

const respond = (ok: boolean) =>
  Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  // Outside the try: during the build it must stop here, or the answer would be static
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("app_status")
      .select("id")
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error("app_status has no row");
    return respond(true);
  } catch (error) {
    // The route is public, so the reason stays in the server log
    console.error(`[supabase] Health check failed: ${error instanceof Error ? error.message : String(error)}`);
    return respond(false);
  }
}
