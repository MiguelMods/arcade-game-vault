// Claude Touch This: landing page ported from the prototype
import Link from "next/link";
import { FeatureIcon, type FeatureIconKind, FloatingSilhouettes } from "@/components/PixelIcons";
import { Reveal } from "@/components/Reveal";
import { type Game, GAMES } from "@/lib/games";

type Feature = { icon: FeatureIconKind; title: string; text: string; color: Game["color"] };

const FEATURES: Feature[] = [
  {
    icon: "gamepad",
    title: "JUEGOS CLÁSICOS",
    text: "Arkanoid, Tetris, Snake y muchos más. Los mejores arcades de todos los tiempos en un solo lugar.",
    color: "cyan",
  },
  {
    icon: "free",
    title: "100% GRATIS",
    text: "Sin suscripciones, sin pagos ocultos. Todos los juegos disponibles de forma gratuita.",
    color: "yellow",
  },
  {
    icon: "trophy",
    title: "LADDER BOARDS",
    text: "Compite con jugadores de todo el mundo. Escala el ranking y demuestra quién es el mejor.",
    color: "magenta",
  },
  {
    icon: "rocket",
    title: "SIEMPRE CRECIENDO",
    text: "Agregamos nuevos juegos constantemente. Vuelve seguido, siempre habrá algo nuevo que jugar.",
    color: "green",
  },
];

export function Landing() {
  return (
    <div className="home fade-in">
      <section className="home-hero">
        <FloatingSilhouettes />
        <div className="home-hero-inner">
          <div className="hero-eyebrow pixel neon-yellow">
            ▸ INSERTA UNA MONEDA<span className="blink">_</span>
          </div>
          <h1 className="home-title">
            <span className="line-1">EL ARCADE</span> <span className="line-2">CLÁSICO ESTÁ</span>{" "}
            <span className="line-3">DE VUELTA</span>
          </h1>
          <p className="home-sub">
            Juega los mejores clásicos directamente en tu navegador.
            <br />
            Sin descargas. Sin costo. Solo diversión.
          </p>
          <div className="home-ctas">
            <Link className="btn xl pulse" href="/biblioteca">
              ▶ EXPLORAR JUEGOS
            </Link>
            <Link className="btn xl magenta" href="/acceso">
              ✦ CREAR CUENTA
            </Link>
          </div>
          <div className="hero-scroll" aria-hidden="true">
            <span>DESLIZA</span>
            <span className="arrow">▼</span>
          </div>
        </div>
      </section>

      <Reveal className="home-section">
        <SectionHead number="01" title="¿POR QUÉ ARCADE VAULT?" color="magenta" />
        <div className="feature-grid">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className={`feature-card ${feature.color}`}
              style={{ transitionDelay: `${index * 80}ms` }}
            >
              <FeatureIcon kind={feature.icon} />
              <div className="ft-title pixel">{feature.title}</div>
              <div className="ft-desc">{feature.text}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead number="02" title="JUEGOS DISPONIBLES AHORA" color="cyan" />
        <div className="mini-rail">
          {GAMES.slice(0, 6).map((game) => (
            <MiniCard key={game.id} game={game} />
          ))}
        </div>
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Link className="btn lg" href="/biblioteca">
            VER TODOS LOS JUEGOS →
          </Link>
        </div>
      </Reveal>
    </div>
  );
}

function SectionHead({ number, title, color }: { number: string; title: string; color: Game["color"] }) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`}>{`// ${number}`}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}

function MiniCard({ game }: { game: Game }) {
  return (
    <Link className="mini-card block" href={`/juego/${game.id}`}>
      <div className="mini-cover">
        <div className={`cover-bg ${game.cover}`}></div>
      </div>
      <div className="mini-meta">
        <div className="mini-title">{game.title}</div>
        <div className="mini-cat">{game.cat}</div>
      </div>
    </Link>
  );
}
