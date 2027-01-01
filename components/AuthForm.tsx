// Claude Touch This: sign in and sign up card, on real Supabase accounts (SPEC 06)
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  AUTH_MESSAGES,
  type AuthErrorKind,
  type AuthField,
  type FieldErrors,
  MAX_NAME_LENGTH,
  normalizeEmail,
  validateSignIn,
  validateSignUp,
} from "@/lib/auth";
import { resendConfirmation, signIn, signUp } from "@/lib/session";

type AuthTab = "signIn" | "signUp";

const EMPTY_FORM: Record<AuthField, string> = { playerName: "", email: "", password: "" };
const FIELD_ORDER: AuthField[] = ["playerName", "email", "password"];
const RESEND_WAIT_SECONDS = 60;

export function AuthForm({ initialTab, hasBadLink }: { initialTab: AuthTab; hasBadLink: boolean }) {
  const router = useRouter();
  const formId = useId();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<AuthErrorKind | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sentEmail, setSentEmail] = useState<string | null>(null);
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
      setSentEmail(null);
    };
  }, [initialTab]);

  const openTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setFieldErrors({});
    setFormError(null);
    setSentEmail(null);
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
    if (!error && !isSignUp) {
      router.push("/biblioteca");
      return;
    }

    setIsSending(false);
    if (!error) {
      setSentEmail(normalizeEmail(form.email));
      setForm({ ...form, password: "" });
    } else if (error === "nameTaken") {
      showFieldErrors({ playerName: error }, formElement);
    } else {
      setFormError(error);
    }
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

        {sentEmail !== null ? (
          <SentNotice email={sentEmail} onSignIn={() => openTab("signIn")} />
        ) : (
          <>
            {hasBadLink && (
              <p className="auth-notice" role="status">
                El enlace no es válido o ya se usó. Si ya confirmaste, inicia sesión.
              </p>
            )}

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
                <p className="auth-notice error" role="alert">
                  {AUTH_MESSAGES[formError]}
                </p>
              )}
              {formError === "emailNotConfirmed" && <ResendButton email={form.email} />}

              <button className="btn lg" type="submit" disabled={isSending} style={{ width: "100%", marginTop: 8 }}>
                {isSending ? "ENVIANDO…" : tab === "signIn" ? "ENTRAR AL VAULT" : "CREAR CUENTA"}
              </button>
            </form>
          </>
        )}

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
    </div>
  );
}

/** Same text for a new account and for an email that already has one, so it reveals nothing. */
function SentNotice({ email, onSignIn }: { email: string; onSignIn: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The form is gone, so the focus moves to the answer
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <div className="auth-sent">
      <h3 ref={titleRef} tabIndex={-1}>
        Revisa tu correo
      </h3>
      <p>
        Enviamos un enlace a <strong>{email}</strong>. Ábrelo para confirmar tu cuenta. Si no llega, busca en spam.
      </p>
      <p>¿Ya tenías cuenta con ese correo? Inicia sesión.</p>
      <ResendButton email={email} isWaiting />
      <button type="button" className="btn" style={{ width: "100%" }} onClick={onSignIn}>
        INICIAR SESIÓN
      </button>
    </div>
  );
}

/** `isWaiting`: an email was just sent, so the wait starts right away. */
function ResendButton({ email, isWaiting = false }: { email: string; isWaiting?: boolean }) {
  const [secondsLeft, setSecondsLeft] = useState(isWaiting ? RESEND_WAIT_SECONDS : 0);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<"sent" | AuthErrorKind | null>(null);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleResend = async () => {
    setIsSending(true);
    setResult(null);
    const error = await resendConfirmation(email);
    setIsSending(false);
    setResult(error ?? "sent");
    if (!error) setSecondsLeft(RESEND_WAIT_SECONDS);
  };

  return (
    <div style={{ marginBottom: 10 }}>
      <button
        type="button"
        className="btn yellow"
        style={{ width: "100%" }}
        disabled={isSending || secondsLeft > 0}
        onClick={handleResend}
      >
        REENVIAR CORREO{secondsLeft > 0 && ` (${secondsLeft})`}
      </button>
      {result && (
        <p className={"auth-notice" + (result === "sent" ? "" : " error")} role="status">
          {result === "sent" ? "Te enviamos otro correo." : AUTH_MESSAGES[result]}
        </p>
      )}
    </div>
  );
}
