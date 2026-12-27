// Claude Touch This: fake session and saved scores, stored in localStorage
"use client";

import { useSyncExternalStore } from "react";

export type SessionUser = { name: string };

export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
};

const USER_KEY = "av_user";
const SCORES_KEY = "av_scores";
const MAX_NAME_LENGTH = 10;

// The storage event only fires in other tabs, so this tab is notified by hand
const listeners = new Set<() => void>();

// localStorage throws when the browser blocks it: the app goes on without saving
function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

function parseJson(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseUser(raw: string | null): SessionUser | null {
  const value = parseJson(raw);
  if (typeof value !== "object" || value === null || !("name" in value)) return null;
  return typeof value.name === "string" ? { name: value.name } : null;
}

// useSyncExternalStore needs the same object while the stored value is unchanged
let cachedRaw: string | null = null;
let cachedUser: SessionUser | null = null;

function getSnapshot(): SessionUser | null {
  const raw = readItem(USER_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedUser = parseUser(raw);
  }
  return cachedUser;
}

function getServerSnapshot(): SessionUser | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function setUser(user: SessionUser | null) {
  writeItem(USER_KEY, user && JSON.stringify(user));
  listeners.forEach((listener) => listener());
}

/** Current user, or null for guests and during server rendering. */
export function useSession(): SessionUser | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Fake login: accepts any name. */
export function signIn(name: string) {
  setUser({ name: (name.trim() || "PLAYER1").toUpperCase().slice(0, MAX_NAME_LENGTH) });
}

export function signOut() {
  setUser(null);
}

export function saveScore(entry: Omit<SavedScore, "at">) {
  const stored = parseJson(readItem(SCORES_KEY));
  const scores: unknown[] = Array.isArray(stored) ? stored : [];
  writeItem(SCORES_KEY, JSON.stringify([...scores, { ...entry, at: Date.now() }]));
}
