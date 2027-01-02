// Claude Touch This: sign in, sign up and account card, on real Supabase accounts (SPEC 06)
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useLayoutEffect, useRef, useState } from "react";
import {
  AUTH_MESSAGES,
  type AuthErrorKind,
  type AuthField,
  type FieldErrors,
  MAX_NAME_LENGTH,
  validateSignIn,
  validateSignUp,
} from "@/lib/auth";
import { type SessionUser, signIn, signOut, signUp, type UserRole, useSession } from "@/lib/session";

type AuthTab = "signIn" | "signUp";

const ROLE_TEXT: Record<UserRole, string> = { player: "JUGADOR", admin: "ADMINISTRADOR" };

const EMPTY_FORM: Record<AuthField, string> = { playerName: "", email: "", password: "" };
const FIELD_ORDER: AuthField[] = ["playerName", "email", "password"];

export function AuthForm({ initialTab }: { initialTab: AuthTab }) {
  const router = useRouter();
  const session = useSession();
  const formId = useId();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<AuthErrorKind | null>(null);
  const [isSending, setIsSending] = useState(false);
  // Goes up on every reset, so an answer that arrives after one is ignored
  const resetCount = useRef(0);

  // The page is hidden, not unmounted, on navigation: clear what was typed
  useLayoutEffect(() => {
    return () => {
      resetCount.current += 1;
      setTab(initialTab);
      setForm(EMPTY_FORM);
      setFieldErrors({});
      setFormError(null);
      setIsSending(false);
    };
  }, [initialTab]);

  const openTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setFieldErrors({});
    setFormError(null);
  };

  const showFieldErrors = (errors: FieldErrors, formElement: HTMLFormElement) => {
    setFieldErrors(errors);
    const firstField = FIELD_ORDER.find((field) => errors[field]);
    const input = firstField && formElement.elements.namedItem(firstField);
    if (input instanceof HTMLElement) input.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    const formElement = event.currentTarget;
    const isSignUp = tab === "signUp";

    setFormError(null);
    const invalid = isSignUp ? validateSignUp(form) : validateSignIn(form);
    if (Object.keys(invalid).length > 0) {
      showFieldErrors(invalid, formElement);
      return;
    }

    const startCount = resetCount.current;
    setFieldErrors({});
    setIsSending(true);
    const error = await (isSignUp ? signUp(form) : signIn(form));
    if (resetCount.current !== startCount) return;

    // The button stays disabled until the library opens and the cleanup runs
    if (!error) {
      router.push("/biblioteca");
      return;
    }

    setIsSending(false);
    if (error === "nameTaken") showFieldErrors({ playerName: error }, formElement);
    else if (error === "emailTaken") showFieldErrors({ email: error }, formElement);
    else if (error === "weakPassword") showFieldErrors({ password: error }, formElement);
    else setFormError(error);
  };

  const renderField = (field: AuthField, label: string, inputProps: React.ComponentProps<"input">) => {
    const error = fieldErrors[field];
    const errorId = `${formId}-${field}-error`;
    return (
      <div className="field">
        <label htmlFor={`${formId}-${field}`}>{label}</label>
        <input
          {...inputProps}
          id={`${formId}-${field}`}
          name={field}
          value={form[field]}
          readOnly={isSending}
          aria-invalid={!!error}
          aria-describedby={error && errorId}
          onChange={(event) => {
            setForm({ ...form, [field]: event.target.value });
            setFieldErrors({ ...fieldErrors, [field]: undefined });
            setFormError(null);
          }}
        />
        {error && (
          <div id={errorId} className="field-error">
            {AUTH_MESSAGES[error]}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div
            className="mono"
            style={{ fontSize: 11, color: "var(--ink-faint)", letterSpacing: "0.16em", marginTop: 6 }}
          >
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>

        {/* While signing in the form stays, so the card does not flash before the library opens */}
        {session.status === "signedIn" && !isSending ? (
          <AccountCard user={session.user} />
        ) : (
          // Hidden while the session loads: it keeps its space, and a signed in player never sees it
          <div className={session.status === "loading" && !isSending ? "invisible" : undefined}>
            <div className="auth-tabs">
              <button
                type="button"
                className={tab === "signIn" ? "on" : ""}
                aria-pressed={tab === "signIn"}
                disabled={isSending}
                onClick={() => openTab("signIn")}
              >
                INICIAR SESIÓN
              </button>
              <button
                type="button"
                className={tab === "signUp" ? "on" : ""}
                aria-pressed={tab === "signUp"}
                disabled={isSending}
                onClick={() => openTab("signUp")}
              >
                CREAR CUENTA
              </button>
            </div>

            {/* noValidate: the browser message would not follow the theme or the language */}
            <form onSubmit={handleSubmit} noValidate>
              {tab === "signUp" &&
                renderField("playerName", "Nombre de jugador", {
                  autoComplete: "nickname",
                  maxLength: MAX_NAME_LENGTH,
                  placeholder: "PX_KAI",
                  // Only looks uppercase here, lib/session.ts converts it when sending
                  className: "uppercase",
                })}
              {renderField("email", "Correo electrónico", {
                type: "email",
                autoComplete: "email",
                placeholder: "jugador@vault.gg",
              })}
              {renderField("password", "Contraseña", {
                type: "password",
                autoComplete: tab === "signIn" ? "current-password" : "new-password",
                placeholder: "••••••••",
              })}

              {formError && (
                <p className="auth-notice" role="alert">
                  {AUTH_MESSAGES[formError]}
                </p>
              )}

              <button className="btn lg" type="submit" disabled={isSending} style={{ width: "100%", marginTop: 8 }}>
                {isSending ? "ENVIANDO…" : tab === "signIn" ? "ENTRAR AL VAULT" : "CREAR CUENTA"}
              </button>
            </form>

            <Link className="btn ghost" href="/biblioteca" style={{ width: "100%", marginTop: 10 }}>
              JUGAR COMO INVITADO
            </Link>

            <div
              style={{
                marginTop: 18,
                textAlign: "center",
                fontSize: 11,
                color: "var(--ink-faint)",
                letterSpacing: "0.1em",
              }}
            >
              AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AccountCard({ user }: { user: SessionUser }) {
  const [isLeaving, setIsLeaving] = useState(false);

  // On success the session ends and this card is replaced by the form
  const handleSignOut = async () => {
    setIsLeaving(true);
    await signOut();
    setIsLeaving(false);
  };

  return (
    <div className="account-card">
      <div className="account-name">{user.name}</div>
      <div className={"role-tag" + (user.role === "admin" ? " admin" : "")}>{ROLE_TEXT[user.role]}</div>
      <Link className="btn" href="/biblioteca">
        IR A LA BIBLIOTECA
      </Link>
      <button type="button" className="btn ghost" disabled={isLeaving} onClick={handleSignOut}>
        CERRAR SESIÓN
      </button>
    </div>
  );
}
