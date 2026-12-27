// Claude Touch This: landing page ported from the prototype
import Link from "next/link";
import { FeatureIcon, type FeatureIconKind, FloatingSilhouettes } from "@/components/PixelIcons";
import { Reveal } from "@/components/Reveal";
import { RECENT_SCORES, TOP_PLAYERS } from "@/lib/activity";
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

const STATS = [
  { value: String(GAMES.length), unit: "JUEGOS", note: "Y CONTANDO" },
  { value: "MILES", unit: "DE PARTIDAS", note: "JUGADAS CADA DÍA" },
  { value: "GLOBAL", unit: "RANKING", note: "COMPITE CON EL MUNDO" },
];

const PERKS = [
  "Acceso a todos los juegos",
  "Ranking global y salón de la fama",
  "Sin anuncios entre partidas",
  "Guarda tus puntuaciones",
  "Nuevos juegos cada mes",
  "Funciona en cualquier navegador",
];

const FAQ = [
  {
    question: "¿REALMENTE ES GRATIS?",
    answer:
      'Sí. Arcade Vault es un proyecto sin fines de lucro hecho por amor a los clásicos. No hay versión "premium" escondida.',
  },
  {
    question: "¿NECESITO CREAR CUENTA?",
    answer:
      "No. Puedes jugar como invitado. Si quieres guardar tu puntuación y aparecer en el ranking, regístrate en 10 segundos.",
  },
  {
    question: "¿CÓMO SOBREVIVEN SIN COBRAR?",
    answer:
      "Es un proyecto comunitario. Si te gusta, compártelo. Esa es toda la moneda que aceptamos.",
  },
];

const formatScore = (score: number) => score.toLocaleString("es-ES");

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
            <Link className="btn xl magenta" href="/acceso?modo=registro">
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

      <Reveal className="home-stats">
        <div className="stats-inner">
          {STATS.map((stat) => (
            <div key={stat.unit} className="stat-block">
              <div className="stat-n neon-yellow">{stat.value}</div>
              <div className="stat-u pixel">{stat.unit}</div>
              <div className="stat-s">{stat.note}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead number="03" title="ACTIVIDAD EN VIVO" color="yellow" />
        <div className="activity-grid">
          <RecentScores />
          <TopPlayers />
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead number="04" title="PRECIOS" color="green" />
        <div className="pricing-grid">
          <PriceCard />
          <div className="pricing-faq">
            {FAQ.map(({ question, answer }) => (
              <div key={question} className="faq-item">
                <div className="faq-q pixel">{question}</div>
                <div className="faq-a">{answer}</div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal className="home-final">
        <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
        <Link className="btn xl pulse final-cta" href="/biblioteca">
          INSERTAR MONEDA →
        </Link>
        <div className="final-tag">Gratis. Sin registro obligatorio. Empieza en segundos.</div>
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

function RecentScores() {
  return (
    <div className="activity-card">
      <div className="ac-head">
        <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
      </div>
      <div className="ticker">
        {RECENT_SCORES.map((entry, index) => (
          <div key={entry.player} className="tick-row" style={{ animationDelay: `${index * 60}ms` }}>
            <span className={`tk-p neon-${entry.color}`}>{entry.player}</span>
            <span className="tk-mid">▸ {entry.game}</span>
            <span className="tk-s">+{formatScore(entry.score)}</span>
            <span className="tk-t">{entry.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopPlayers() {
  return (
    <div className="activity-card">
      <div className="ac-head">
        <div className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</div>
        <Link className="lb-link" href="/salon">
          VER SALÓN →
        </Link>
      </div>
      <div className="top-list">
        {TOP_PLAYERS.map(({ rank, player, score }) => (
          <div key={rank} className={rank <= 3 ? `top-row top${rank}` : "top-row"}>
            <span className="tp-rk">#{String(rank).padStart(2, "0")}</span>
            <span className="tp-p">{player}</span>
            <span className="tp-s">{formatScore(score)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PriceCard() {
  return (
    <div className="price-card">
      <div className="pc-label pixel">PLAN ÚNICO</div>
      <div className="pc-name pixel">JUGADOR VAULT</div>
      <div className="pc-amount">
        <span className="pc-amount-n">$0</span>
        <span className="pc-amount-u">/ SIEMPRE</span>
      </div>
      <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
      <ul className="pc-list">
        {PERKS.map((perk) => (
          <li key={perk}>✔ {perk}</li>
        ))}
      </ul>
      <Link className="btn xl pulse" style={{ width: "100%" }} href="/acceso?modo=registro">
        EMPEZAR GRATIS →
      </Link>
      <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
      <div className="pc-stamp pixel">
        FREE
        <br />
        PLAY
      </div>
    </div>
  );
}
