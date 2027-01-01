// Claude Touch This: player for all games. ROCAS is playable (SPEC 04) and saves scores (SPEC 06), the other seven are simulated
"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PixelArrow, RocasGame, type RocasHandle, RocasTouchControls } from "@/components/RocasGame";
import type { Game } from "@/lib/games";
import { savePlayerScore } from "@/lib/playerScores";
import type { RocasStats } from "@/lib/rocas";
import { type Session, useSession } from "@/lib/session";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;
const TICK_MS = 220;

// Claude Touch This: replaces the old paused and over flags (SPEC 04)
type PlayerPhase = "ready" | "playing" | "paused" | "over";

type SaveStatus = "idle" | "saving" | "saved" | "failed";

const ROCAS_CONTROLS = [
  {
    keys: (
      <>
        <span className="sr-only">Flechas izquierda y derecha</span>
        <PixelArrow direction="left" /> <PixelArrow direction="right" />
      </>
    ),
    action: "Girar",
  },
  {
    keys: (
      <>
        <span className="sr-only">Flecha arriba</span>
        <PixelArrow direction="up" />
      </>
    ),
    action: "Propulsar",
  },
  { keys: "ESPACIO", action: "Disparar" },
  { keys: "P / ESC", action: "Pausar" },
];
const ROCAS_START: RocasStats = { score: 0, lives: LIVES, level: 1, isOver: false };

export function GamePlayer({ game }: { game: Game }) {
  const session = useSession();
  const [fakeScore, setFakeScore] = useState(0);
  const isRocas = game.id === "rocas";
  const startPhase: PlayerPhase = isRocas ? "ready" : "playing";
  const [phase, setPhase] = useState<PlayerPhase>(startPhase);
  const [rocasStats, setRocasStats] = useState(ROCAS_START);
  const [matchId, setMatchId] = useState(0);
  // Tied to its match, so a late answer never marks the next one as saved
  const [save, setSave] = useState<{ matchId: number; status: SaveStatus }>({ matchId: 0, status: "idle" });
  const modalRef = useRef<HTMLDivElement>(null);
  const rocasRef = useRef<RocasHandle>(null);
  const playerName = session.user?.name ?? "INVITADO";
  const saveStatus = save.matchId === matchId ? save.status : "idle";
  const { score, lives, level } = isRocas
    ? rocasStats
    : { score: fakeScore, lives: LIVES, level: 1 + Math.floor(fakeScore / POINTS_PER_LEVEL) };

  const handleStatsChange = useCallback((stats: RocasStats) => {
    setRocasStats(stats);
    if (stats.isOver) setPhase("over");
  }, []);

  // Fake gameplay: the score goes up by itself
  useEffect(() => {
    if (isRocas || phase !== "playing") return;
    const timer = setInterval(
      () =>
        setFakeScore((current) => current + Math.floor(10 + Math.random() * 90)),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [isRocas, phase]);

  // Claude Touch This: ROCAS pauses with P or Escape, and by itself when the window loses focus
  useEffect(() => {
    if (!isRocas || (phase !== "playing" && phase !== "paused")) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "Escape" && event.key.toLowerCase() !== "p") return;
      event.preventDefault();
      setPhase(phase === "paused" ? "playing" : "paused");
    };
    const pause = () => setPhase("paused");
    const handleVisibilityChange = () => {
      if (document.hidden) pause();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isRocas, phase]);

  useEffect(() => {
    if (phase === "over") modalRef.current?.focus();
  }, [phase]);

  const restart = (nextPhase: PlayerPhase) => {
    setFakeScore(0);
    setRocasStats(ROCAS_START);
    setMatchId((current) => current + 1);
    setPhase(nextPhase);
  };

  // The page is hidden, not unmounted, on navigation: leave a new game ready
  useLayoutEffect(() => {
    return () => restart(startPhase);
  }, [startPhase]);

  const handleSave = async () => {
    if (saveStatus === "saving" || saveStatus === "saved") return;
    setSave({ matchId, status: "saving" });
    const isSaved = await savePlayerScore(game.id, score);
    setSave((current) => (current.matchId === matchId ? { matchId, status: isSaved ? "saved" : "failed" } : current));
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud" inert={phase === "over"}>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {playerName}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim()}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            disabled={phase === "ready"}
            onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}
          >
            {phase === "paused" ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            type="button"
            className="btn magenta"
            disabled={phase === "ready"}
            onClick={() => setPhase("over")}
          >
            FIN
          </button>
          <Link className="btn ghost" href={`/juego/${game.id}`}>
            SALIR
          </Link>
        </div>
      </div>

      <div className={isRocas ? "crt crt-rocas" : "crt"}>
        <div className="crt-screen">
          {isRocas ? (
            <RocasGame
              key={matchId}
              ref={rocasRef}
              isRunning={phase === "playing"}
              onStatsChange={handleStatsChange}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {phase === "ready" && (
            <div className="crt-content rocas-ready">
              <dl className="rocas-controls">
                {ROCAS_CONTROLS.map(({ keys, action }) => (
                  <div key={action}>
                    <dt>{keys}</dt>
                    <dd>{action}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className="btn yellow" onClick={() => setPhase("playing")}>
                JUGAR
              </button>
            </div>
          )}
          {phase === "paused" && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {isRocas && <RocasTouchControls gameRef={rocasRef} isEnabled={phase === "playing"} />}

      {phase === "over" && (
        <div className="modal-bd">
          <div
            ref={modalRef}
            className="modal outline-none"
            role="dialog"
            aria-modal="true"
            aria-label="Fin del juego"
            tabIndex={-1}
          >
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {isRocas ? (
              <SaveScore session={session} status={saveStatus} onSave={handleSave} />
            ) : (
              <p className="save-note">Juego de demostración: todavía no guarda puntuaciones.</p>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={() => restart("playing")}>
                JUGAR DE NUEVO
              </button>
              <Link className="btn magenta" href="/biblioteca">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SaveScore({ session, status, onSave }: { session: Session; status: SaveStatus; onSave: () => void }) {
  if (status === "saved") {
    return (
      <div className="toast-saved" role="status">
        ▸ PUNTUACIÓN GUARDADA_
      </div>
    );
  }
  if (session.status === "loading") return null;
  if (session.status === "guest") {
    return (
      <p className="save-note">
        <Link href="/acceso">Inicia sesión</Link> para guardar tus próximas puntuaciones.
      </p>
    );
  }
  return (
    <>
      <div className="save-name">{session.user.name}</div>
      <button type="button" className="btn yellow" disabled={status === "saving"} onClick={onSave}>
        GUARDAR PUNTUACIÓN
      </button>
      {status === "failed" && (
        <p className="save-note error" role="alert">
          No se pudo guardar. Intenta de nuevo.
        </p>
      )}
    </>
  );
}
