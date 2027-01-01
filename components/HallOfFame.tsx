// Claude Touch This: hall of fame with game tabs, podium and table, ported from the prototype
"use client";

import Link from "next/link";
import { useState } from "react";
import { GAMES } from "@/lib/games";
import { type ScoreRow, seededScores } from "@/lib/scores";
import { useSession } from "@/lib/session";

const TOP_CLASSES = [" top1", " top2", " top3"];
const ROW_DELAY_MS = 50;
// Narrower columns, so the table fits on phones
const PHONE_COLUMNS = "max-[480px]:grid-cols-[40px_1fr_86px_76px]";

const formatRank = (rank: number) => String(rank).padStart(2, "0");
const formatScore = (score: number) => score.toLocaleString("es-ES");

function PodiumSlot({ row, medal }: { row: ScoreRow; medal: "gold" | "silver" | "bronze" }) {
  const isChampion = medal === "gold";
  return (
    <div className={`podium-slot ${medal}`}>
      {isChampion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>
          CAMPEÓN
        </div>
      )}
      <div className="rank-num" style={isChampion ? { fontSize: 36, marginTop: 4 } : undefined}>
        {formatRank(row.rank)}
      </div>
      <div className="name">{row.name}</div>
      <div className="score" style={isChampion ? { fontSize: 20 } : undefined}>
        {formatScore(row.score)}
      </div>
      <div className="date">{row.date}</div>
    </div>
  );
}

export function HallOfFame() {
  const { user } = useSession();
  const [game, setGame] = useState(GAMES[0]);
  const rows = seededScores(game.id.length * 23 + 7, 12);
  const [first, second, third] = rows;

  // Mock personal best: it does not read the scores saved by the player
  const userRank = 8 + (game.id.length % 4);
  const userScore = rows[5].score - 2400;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {GAMES.map((option) => (
          <button
            key={option.id}
            type="button"
            className={"chip" + (option.id === game.id ? " active" : "")}
            aria-pressed={option.id === game.id}
            onClick={() => setGame(option)}
          >
            {option.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <PodiumSlot row={second} medal="silver" />
        <PodiumSlot row={first} medal="gold" />
        <PodiumSlot row={third} medal="bronze" />
      </div>

      <div className="hall-table">
        <div className={`th max-[480px]:text-[8px] max-[480px]:tracking-normal ${PHONE_COLUMNS}`}>
          <div>RANGO</div>
          <div>JUGADOR</div>
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        {rows.map((row, i) => (
          <div
            key={row.name + i}
            className={`tr ${PHONE_COLUMNS}${TOP_CLASSES[i] ?? ""}`}
            style={{ animationDelay: `${i * ROW_DELAY_MS}ms` }}
          >
            <div className="rk">#{formatRank(row.rank)}</div>
            <div className="pl">{row.name}</div>
            <div className="sc">{formatScore(row.score)}</div>
            <div className="dt">{row.date}</div>
          </div>
        ))}
        {user && (
          <>
            <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
            <div className={`tr you ${PHONE_COLUMNS}`} style={{ animationDelay: `${(rows.length + 1) * ROW_DELAY_MS}ms` }}>
              <div className="rk" style={{ color: "var(--yellow)" }}>
                #{formatRank(userRank)}
              </div>
              <div className="pl" style={{ color: "var(--yellow)" }}>
                {user.name}
              </div>
              <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                {formatScore(userScore)}
              </div>
              <div className="dt">11/05/2026</div>
            </div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link className="btn lg" href="/biblioteca">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
