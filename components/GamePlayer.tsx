// Claude Touch This: simulated player ported from the prototype, no real game runs here
"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PixelArrow, RocasGame, type RocasHandle, RocasTouchControls } from "@/components/RocasGame";
import type { Game } from "@/lib/games";
import type { RocasStats } from "@/lib/rocas";
import { saveScore, useSession } from "@/lib/session";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;
const TICK_MS = 220;
const MAX_NAME_LENGTH = 10;

// Claude Touch This: replaces the old paused and over flags (SPEC 04)
type PlayerPhase = "ready" | "playing" | "paused" | "over";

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
  const user = useSession();
  const [fakeScore, setFakeScore] = useState(0);
  // Claude Touch This: ROCAS is a real game, the other seven are simulated
  const isRocas = game.id === "rocas";
  const startPhase: PlayerPhase = isRocas ? "ready" : "playing";
  const [phase, setPhase] = useState<PlayerPhase>(startPhase);
  const [rocasStats, setRocasStats] = useState(ROCAS_START);
  const [matchId, setMatchId] = useState(0);
  const [saved, setSaved] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const rocasRef = useRef<RocasHandle>(null);
  const playerName = typedName ?? user?.name ?? "INVITADO";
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
    setSaved(false);
  };

  // The page is hidden, not unmounted, on navigation: leave a new game ready
  useLayoutEffect(() => {
    return () => {
      restart(startPhase);
      setTypedName(null);
    };
  }, [startPhase]);

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    saveScore({ game: game.id, score, name: playerName });
    setSaved(true);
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
            {saved ? (
              <div className="toast-saved" role="status">
                ▸ PUNTUACIÓN GUARDADA_
              </div>
            ) : (
              <form className="input-row max-[480px]:flex-wrap" onSubmit={handleSave}>
                <input
                  value={playerName}
                  onChange={(event) => setTypedName(event.target.value.toUpperCase().slice(0, MAX_NAME_LENGTH))}
                  placeholder="TUS INICIALES"
                  aria-label="Tus iniciales"
                />
                <button type="submit" className="btn yellow">
                  GUARDAR PUNTUACIÓN
                </button>
              </form>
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
