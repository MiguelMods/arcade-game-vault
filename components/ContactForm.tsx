// Claude Touch This: contact form ported from the prototype, it emails the team through a Server Action
"use client";

import { type FormEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { sendContactMessage } from "@/app/acerca/actions";
import {
  CONTACT_LIMITS,
  type ContactError,
  type ContactField,
  type ContactFields,
  type ContactResult,
  validateContact,
} from "@/lib/contact";

const EMPTY_FORM: ContactFields = { name: "", email: "", message: "" };

const ERROR_TEXT: Record<ContactError["kind"], string> = {
  empty: "COMPLETA TODOS LOS CAMPOS",
  invalidEmail: "ESCRIBE UN CORREO VÁLIDO",
  tooLong: "EL TEXTO ES DEMASIADO LARGO",
  sendFailed: "NO SE PUDO ENVIAR. INTENTA DE NUEVO",
};

export function ContactForm() {
  const formId = useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [sentName, setSentName] = useState<string | null>(null);
  const [error, setError] = useState<ContactError | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  // Goes up on every reset, so an answer that arrives after one is ignored
  const resetCount = useRef(0);

  const reset = () => {
    resetCount.current += 1;
    if (honeypotRef.current) honeypotRef.current.value = "";
    setIsSending(false);
    setForm(EMPTY_FORM);
    setSentName(null);
    setError(null);
    setIsShaking(false);
  };

  // The page is hidden, not unmounted, on navigation: start clean next time
  useLayoutEffect(() => reset, []);

  // An empty-form error marks every empty field, the others mark only their own
  const isInvalid = (field: ContactField) => {
    if (error?.kind === "empty") return !form[field].trim();
    return error !== null && "field" in error && error.field === field;
  };

  const showError = (nextError: ContactError, formElement: HTMLFormElement) => {
    setError(nextError);
    setIsShaking(true);
    if (!("field" in nextError)) return;
    const input = formElement.elements.namedItem(nextError.field);
    if (input instanceof HTMLElement) input.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    const formElement = event.currentTarget;
    const invalid = validateContact(form);
    if (invalid) {
      showError(invalid, formElement);
      return;
    }

    const startCount = resetCount.current;
    setError(null);
    setIsSending(true);
    let result: ContactResult;
    try {
      result = await sendContactMessage({ ...form, website: honeypotRef.current?.value ?? "" });
    } catch {
      // The request itself failed, for example without connection
      result = { ok: false, error: { kind: "sendFailed" } };
    }
    if (resetCount.current !== startCount) return;

    setIsSending(false);
    if (result.ok) setSentName(form.name.trim());
    else showError(result.error, formElement);
  };

  const fieldProps = (field: ContactField) => ({
    id: `${formId}-${field}`,
    name: field,
    value: form[field],
    maxLength: CONTACT_LIMITS[field],
    readOnly: isSending,
    "aria-invalid": isInvalid(field),
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [field]: event.target.value });
      setError(null);
    },
  });

  return (
    // noValidate: the browser message would not follow the theme or the language
    <form
      className={"contact-form" + (isShaking ? " shake" : "")}
      onSubmit={handleSubmit}
      onAnimationEnd={() => setIsShaking(false)}
      noValidate
    >
      {sentName === null ? (
        <>
          <div className="field">
            <label htmlFor={`${formId}-name`}>NOMBRE</label>
            <input {...fieldProps("name")} autoComplete="name" placeholder="px_kai" />
          </div>
          <div className="field">
            <label htmlFor={`${formId}-email`}>CORREO ELECTRÓNICO</label>
            <input {...fieldProps("email")} type="email" autoComplete="email" placeholder="jugador@vault.gg" />
          </div>
          <div className="field">
            <label htmlFor={`${formId}-message`}>MENSAJE</label>
            <textarea {...fieldProps("message")} rows={5} placeholder="Cuéntanos qué tienes en mente…" />
          </div>
          {/* Honeypot: only bots fill it. Uncontrolled, to also catch values set without events */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor={`${formId}-website`}>SITIO WEB</label>
            <input ref={honeypotRef} id={`${formId}-website`} name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {error && (
            <div className="form-error" role="alert">
              {ERROR_TEXT[error.kind]}
            </div>
          )}
          <button className="btn xl press" type="submit" disabled={isSending} style={{ width: "100%" }}>
            {isSending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <SentTerminal name={sentName} onReset={reset} />
      )}
    </form>
  );
}

function SentTerminal({ name, onReset }: { name: string; onReset: () => void }) {
  return (
    <div className="terminal-success" role="status">
      <div className="term-bar">
        <span className="dot r"></span>
        <span className="dot y"></span>
        <span className="dot g"></span>
        <span className="term-title">VAULT-OS // TERMINAL</span>
      </div>
      <div className="term-body">
        <div className="line">
          <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
        </div>
        <div className="line dim">[OK] Conectando con servidor…</div>
        <div className="line dim">[OK] Validando contenido…</div>
        <div className="line dim">[OK] Transmitiendo paquete…</div>
        <div className="line success">
          &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {name.toUpperCase()}.
          <span className="caret">_</span>
        </div>
        <div style={{ marginTop: 18 }}>
          <button className="btn ghost" type="button" onClick={onReset}>
            ENVIAR OTRO MENSAJE
          </button>
        </div>
      </div>
    </div>
  );
}
