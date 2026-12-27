// Claude Touch This: simulated contact form ported from the prototype, it sends and stores nothing
"use client";

import { type FormEvent, useId, useLayoutEffect, useState } from "react";

const EMPTY_FORM = { name: "", email: "", message: "" };

type FieldName = keyof typeof EMPTY_FORM;

const FIELD_NAMES: FieldName[] = ["name", "email", "message"];

export function ContactForm() {
  const formId = useId();
  const [form, setForm] = useState(EMPTY_FORM);
  const [sentName, setSentName] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const reset = () => {
    setForm(EMPTY_FORM);
    setSentName(null);
    setHasError(false);
    setIsShaking(false);
  };

  // The page is hidden, not unmounted, on navigation: start clean next time
  useLayoutEffect(() => reset, []);

  const isEmpty = (field: FieldName) => !form[field].trim();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const firstEmpty = FIELD_NAMES.find(isEmpty);
    if (!firstEmpty) {
      setSentName(form.name.trim());
      return;
    }
    setHasError(true);
    setIsShaking(true);
    const input = event.currentTarget.elements.namedItem(firstEmpty);
    if (input instanceof HTMLElement) input.focus();
  };

  const fieldProps = (field: FieldName) => ({
    id: `${formId}-${field}`,
    name: field,
    value: form[field],
    "aria-invalid": hasError && isEmpty(field),
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [field]: event.target.value });
      setHasError(false);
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
          {hasError && (
            <div className="form-error" role="alert">
              COMPLETA TODOS LOS CAMPOS
            </div>
          )}
          <button className="btn xl press" type="submit" style={{ width: "100%" }}>
            ▶ ENVIAR MENSAJE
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
