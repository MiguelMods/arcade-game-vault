// Claude Touch This: fake sign in and sign up card ported from the prototype
"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useLayoutEffect, useState } from "react";
import { signIn, signOut } from "@/lib/session";

type AuthTab = "signIn" | "signUp";

export function AuthForm({ initialTab }: { initialTab: AuthTab }) {
  const router = useRouter();
  const fieldId = useId();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // The page is hidden, not unmounted, on navigation: clear what was typed
  useLayoutEffect(() => {
    return () => {
      setTab(initialTab);
      setUserName("");
      setEmail("");
      setPassword("");
    };
  }, [initialTab]);

  // A real backend would check the credentials here
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    signIn(userName);
    router.push("/biblioteca");
  };

  const handleGuest = () => {
    signOut();
    router.push("/biblioteca");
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

        <div className="auth-tabs">
          <button
            type="button"
            className={tab === "signIn" ? "on" : ""}
            aria-pressed={tab === "signIn"}
            onClick={() => setTab("signIn")}
          >
            INICIAR SESIÓN
          </button>
          <button
            type="button"
            className={tab === "signUp" ? "on" : ""}
            aria-pressed={tab === "signUp"}
            onClick={() => setTab("signUp")}
          >
            CREAR CUENTA
          </button>
        </div>

        {/* noValidate: the fake login accepts anything, even an invalid email */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor={`${fieldId}-user`}>Usuario</label>
            <input
              id={`${fieldId}-user`}
              autoComplete="username"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              placeholder="px_kai"
            />
          </div>
          {tab === "signUp" && (
            <div className="field slide-in">
              <label htmlFor={`${fieldId}-email`}>Correo electrónico</label>
              <input
                id={`${fieldId}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="jugador@vault.gg"
              />
            </div>
          )}
          <div className="field">
            <label htmlFor={`${fieldId}-password`}>Contraseña</label>
            <input
              id={`${fieldId}-password`}
              type="password"
              autoComplete={tab === "signIn" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button className="btn lg" type="submit" style={{ width: "100%", marginTop: 8 }}>
            {tab === "signIn" ? "ENTRAR AL VAULT" : "CREAR Y JUGAR"}
          </button>
        </form>

        <button type="button" className="btn ghost" style={{ width: "100%", marginTop: 10 }} onClick={handleGuest}>
          JUGAR COMO INVITADO
        </button>

        <div className="auth-divider">O CONTINÚA CON</div>
        {/* Visual only: social login is out of scope */}
        <div className="social">
          <button className="btn ghost" type="button">
            ◆ GOOGLE
          </button>
          <button className="btn ghost" type="button">
            ▣ GITHUB
          </button>
        </div>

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
