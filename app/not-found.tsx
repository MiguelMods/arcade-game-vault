// Claude Touch This: themed 404, used for unknown URLs and unknown games
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="av-hero fade-in">
      <h1 className="flicker">404</h1>
      <div className="sub">ESTA PANTALLA NO EXISTE</div>
      <p style={{ margin: "24px 0 32px", color: "var(--ink-dim)" }}>
        Revisa la dirección o vuelve al vault para elegir un juego.
      </p>
      <Link className="btn lg" href="/biblioteca">
        VOLVER AL VAULT
      </Link>
    </section>
  );
}
