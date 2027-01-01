// Claude Touch This: real accounts on Supabase (SPEC 06). Scores stay in localStorage until step 8
"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { type AuthErrorKind, normalizeEmail, normalizePlayerName, type SignInFields, type SignUpFields, toAuthErrorKind } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type UserRole = Database["public"]["Enums"]["user_role"];
export type SessionUser = { id: string; name: string; role: UserRole };
export type Session =
  | { status: "loading"; user: null }
  | { status: "guest"; user: null }
  | { status: "signedIn"; user: SessionUser };

const LOADING: Session = { status: "loading", user: null };
const GUEST: Session = { status: "guest", user: null };
const PROFILE_TIMEOUT_MS = 8000;

let session: Session = LOADING;
let isStarted = false;
// Whose profile is loaded or loading, so an old answer never replaces a newer one
let currentUserId: string | null = null;
const listeners = new Set<() => void>();

function setSession(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Without a readable profile the name comes from the sign up data, and the role is the lowest one. */
async function loadUser(user: User): Promise<SessionUser> {
  const savedName: unknown = user.user_metadata.player_name;
  const fallback: SessionUser = {
    id: user.id,
    name: typeof savedName === "string" ? normalizePlayerName(savedName) : "JUGADOR",
    role: "player",
  };

  try {
    const { data, error } = await createClient()
      .from("profiles")
      .select("player_name, role")
      .eq("id", user.id)
      .abortSignal(AbortSignal.timeout(PROFILE_TIMEOUT_MS))
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? { id: user.id, name: data.player_name, role: data.role } : fallback;
  } catch (error) {
    console.warn(`[supabase] Could not read the profile: ${describe(error)}`);
    return fallback;
  }
}

function handleAuthUser(user: User | null) {
  if (!user) {
    currentUserId = null;
    setSession(GUEST);
    return;
  }
  // Supabase repeats the event on every token refresh and when the tab is shown again
  if (user.id === currentUserId) return;

  currentUserId = user.id;
  setSession(LOADING);
  // Out of the auth callback: Supabase calls made inside it can block each other
  setTimeout(async () => {
    const sessionUser = await loadUser(user);
    if (currentUserId === user.id) setSession({ status: "signedIn", user: sessionUser });
  }, 0);
}

// Runs once per page load. Supabase also reports the changes made in other tabs
function start() {
  if (isStarted) return;
  isStarted = true;
  try {
    createClient().auth.onAuthStateChange((_event, authSession) => handleAuthUser(authSession?.user ?? null));
  } catch (error) {
    console.warn(`[supabase] Accounts are off: ${describe(error)}`);
    setSession(GUEST);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => session;
const getServerSnapshot = () => LOADING;

/** Current session. It is `loading` during server rendering and until the browser reads it. */
export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Runs one request and returns its error, or null when it worked. */
async function runAuth(
  request: (supabase: ReturnType<typeof createClient>) => Promise<AuthErrorKind | null>,
): Promise<AuthErrorKind | null> {
  try {
    return await request(createClient());
  } catch (error) {
    console.warn(`[supabase] Auth request failed: ${describe(error)}`);
    return "failed";
  }
}

/** Creates the account and sends the confirmation email. It does not open a session. */
export function signUp(fields: SignUpFields): Promise<AuthErrorKind | null> {
  return runAuth(async (supabase) => {
    const playerName = normalizePlayerName(fields.playerName);
    const checkName = () => supabase.rpc("is_player_name_available", { candidate: playerName });

    const nameCheck = await checkName();
    if (nameCheck.error) return "failed";
    if (!nameCheck.data) return "nameTaken";

    const { error } = await supabase.auth.signUp({
      email: normalizeEmail(fields.email),
      password: fields.password,
      options: { data: { player_name: playerName } },
    });
    if (!error) return null;

    // Someone may have taken the name in between, and that error has no code of its own
    const { data: isStillFree } = await checkName();
    return isStillFree === false ? "nameTaken" : toAuthErrorKind(error.code);
  });
}

export function signIn(fields: SignInFields): Promise<AuthErrorKind | null> {
  return runAuth(async (supabase) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(fields.email),
      password: fields.password,
    });
    return error && toAuthErrorKind(error.code);
  });
}

export function resendConfirmation(email: string): Promise<AuthErrorKind | null> {
  return runAuth(async (supabase) => {
    const { error } = await supabase.auth.resend({ type: "signup", email: normalizeEmail(email) });
    return error && toAuthErrorKind(error.code);
  });
}

/** Closes the session in this browser only. Other devices stay signed in. */
export function signOut(): Promise<AuthErrorKind | null> {
  return runAuth(async (supabase) => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    return error && toAuthErrorKind(error.code);
  });
}

export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
};

const SCORES_KEY = "av_scores";

/** Old browser-only scores. Step 8 replaces this with the scores table. */
export function saveScore(entry: Omit<SavedScore, "at">) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SCORES_KEY) ?? "[]");
    const scores: unknown[] = Array.isArray(stored) ? stored : [];
    localStorage.setItem(SCORES_KEY, JSON.stringify([...scores, { ...entry, at: Date.now() }]));
  } catch {
    // The browser may block localStorage: the app goes on without saving
  }
}
