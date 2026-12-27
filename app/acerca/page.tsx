// Claude Touch This: about and contact page ported from the prototype
import { ContactForm } from "@/components/ContactForm";
import { HighlightIcon, type HighlightIconKind } from "@/components/PixelIcons";
import { Reveal } from "@/components/Reveal";
import type { Game } from "@/lib/games";

type Highlight = { icon: HighlightIconKind; text: string; color: Game["color"] };

const HIGHLIGHTS: Highlight[] = [
  { icon: "heart", text: "HECHO CON ❤️ PARA JUGADORES", color: "magenta" },
  { icon: "browser", text: "JUEGOS EN HTML — CORREN EN CUALQUIER NAVEGADOR", color: "cyan" },
  { icon: "plant", text: "PROYECTO EN CONSTANTE CRECIMIENTO", color: "green" },
];

const DIVIDER_PIXELS = 24;

export default function AboutPage() {
  return (
    <div className="about fade-in">
      <section className="about-hero">
        <div className="kicker pixel neon-yellow">▸ ACERCA DE</div>
        <h1 className="about-title">ACERCA DE ARCADE VAULT</h1>
        <p className="about-mission">
          ARCADE VAULT nació del amor por los videojuegos clásicos. Nuestra misión es preservar y celebrar los
          arcades que definieron una generación, haciéndolos accesibles para todos, en cualquier lugar y sin
          costo.
        </p>

        <div className="highlight-row">
          {HIGHLIGHTS.map((highlight, index) => (
            <div
              key={highlight.icon}
              className={`highlight ${highlight.color}`}
              style={{ transitionDelay: `${index * 80}ms` }}
            >
              <HighlightIcon kind={highlight.icon} />
              <div className="hl-text pixel">{highlight.text}</div>
            </div>
          ))}
        </div>
      </section>

      <Reveal as="div" className="about-divider" aria-hidden="true">
        <div className="div-bar"></div>
        <div className="div-pixels">
          {Array.from({ length: DIVIDER_PIXELS }, (_, index) => (
            <span key={index} style={{ animationDelay: `${index * 80}ms` }}></span>
          ))}
        </div>
        <div className="div-bar"></div>
      </Reveal>

      <Reveal className="about-contact">
        <div className="contact-grid">
          <div className="contact-intro">
            <div className="kicker pixel neon-cyan">▸ CONTACTO</div>
            <h2 className="contact-title">CONTÁCTANOS</h2>
            <p className="contact-sub">
              ¿Tienes alguna sugerencia, quieres proponer un juego, o simplemente quieres saludar? Escríbenos.
            </p>
            <div className="contact-tips">
              <div className="tip">
                <span className="tip-led"></span>RESPUESTA EN 24-48H
              </div>
              <div className="tip">
                <span className="tip-led y"></span>SUGERENCIAS BIENVENIDAS
              </div>
              <div className="tip">
                <span className="tip-led m"></span>SIN SPAM, JAMÁS
              </div>
            </div>
          </div>
          <ContactForm />
        </div>
      </Reveal>
    </div>
  );
}
