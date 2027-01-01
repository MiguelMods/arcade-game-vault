// Claude Touch This: top navbar and mobile menu ported from the prototype, with the real session (SPEC 06)
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useSession } from "@/lib/session";

/** Reads the URL, so it must be rendered inside a Suspense boundary. */
export function Nav() {
  return <NavBar pathname={usePathname()} />;
}

/** Also works as the Suspense fallback: without pathname no link is active. */
export function NavBar({ pathname }: { pathname?: string }) {
  const [open, setOpen] = useState(false);
  const { status, user } = useSession();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const linkProps = (href: string, isActive: boolean) => ({
    href,
    className: isActive ? "active" : undefined,
    "aria-current": pathname === href ? ("page" as const) : undefined,
    onClick: close,
  });
  const homeLink = linkProps("/", pathname === "/");
  // The library stays active while browsing or playing a game
  const libraryLink = linkProps("/biblioteca", pathname === "/biblioteca" || !!pathname?.startsWith("/juego/"));
  const hallLink = linkProps("/salon", pathname === "/salon");
  const aboutLink = linkProps("/acerca", pathname === "/acerca");
  const authLink = linkProps("/acceso", pathname === "/acceso");

  return (
    <>
      <nav className="av-nav" aria-label="Principal">
        <Link className="logo" href="/">
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link {...homeLink}>Inicio</Link>
          <Link {...libraryLink}>Biblioteca</Link>
          <Link {...hallLink}>Salón de la Fama</Link>
          <Link {...aboutLink}>Acerca de</Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {status === "loading" ? (
          // Keeps the place of the button, so the bar does not jump
          <span className="btn ghost auth-btn pointer-events-none" aria-hidden="true">
            <span className="invisible">Iniciar Sesión</span>
          </span>
        ) : user ? (
          <button type="button" className="btn ghost auth-btn" title="Cerrar sesión" onClick={signOut}>
            <span>{user.name}</span>
            {user.role === "admin" && <span className="role-tag admin">ADMIN</span>}
          </button>
        ) : (
          <Link className="btn auth-btn" href="/acceso">
            Iniciar Sesión
          </Link>
        )}
        <button
          type="button"
          className="btn ghost hamburger"
          aria-label="Menú"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          ≡
        </button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close}></div>
      {/* inert keeps the hidden panel out of the keyboard order */}
      <aside className={"av-mobile-panel" + (open ? " open" : "")} aria-label="Menú" inert={!open}>
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>
          MENÚ
        </div>
        <Link {...homeLink}>Inicio</Link>
        <Link {...libraryLink}>Biblioteca</Link>
        <Link {...hallLink}>Salón de la Fama</Link>
        <Link {...aboutLink}>Acerca de</Link>
        <Link {...authLink}>{user ? "Cuenta" : "Iniciar Sesión"}</Link>
        <div style={{ flex: 1 }}></div>
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
