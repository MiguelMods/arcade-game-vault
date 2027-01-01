// Claude Touch This: scores of the signed in player, in the scores table (SPEC 06)
import { createClient } from "@/lib/supabase/client";

export type BestScore = { score: number; createdAt: string };
export type BestScoreResult = { ok: true; best: BestScore | null } | { ok: false };

const TIMEOUT_MS = 10000;

const logFailure = (action: string, error: unknown) =>
  console.warn(`[supabase] Could not ${action}: ${error instanceof Error ? error.message : String(error)}`);

/** Saves one match of the signed in player. Returns false when it was not saved. */
export async function savePlayerScore(gameId: string, score: number): Promise<boolean> {
  try {
    // The database fills in user_id from the session, and rejects it if it is sent
    const { error } = await createClient()
      .from("scores")
      .insert({ game_id: gameId, score })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw new Error(error.message);
    return true;
  } catch (error) {
    logFailure("save the score", error);
    return false;
  }
}

/** Highest score of the signed in player. `best` is null without matches: RLS hides everyone else's. */
export async function getBestScore(gameId: string): Promise<BestScoreResult> {
  try {
    const { data, error } = await createClient()
      .from("scores")
      .select("score, created_at")
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .order("created_at")
      .limit(1)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { ok: true, best: data && { score: data.score, createdAt: data.created_at } };
  } catch (error) {
    logFailure("read the best score", error);
    return { ok: false };
  }
}
