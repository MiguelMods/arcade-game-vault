// Claude Touch This: game library with search and category filters, ported from the prototype
"use client";

import { useState } from "react";
import { GameCard } from "@/components/GameCard";
import { type CategoryFilter, CATS, GAMES } from "@/lib/games";

export function Library() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("TODOS");

  const filteredGames = GAMES.filter(
    (game) =>
      (category === "TODOS" || game.cat === category) &&
      game.title.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>

      <div className="av-filters">
        <div className="av-search">
          <span className="ico">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar un juego por nombre…"
            aria-label="Buscar un juego por nombre"
          />
        </div>
        <div className="av-chips">
          {CATS.map((cat) => (
            <button
              key={cat}
              type="button"
              className={"chip" + (category === cat ? " active" : "")}
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="av-grid">
        {filteredGames.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
        {filteredGames.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: 80, color: "var(--ink-faint)" }}>
            <div className="pixel" style={{ fontSize: 14, color: "var(--magenta)", marginBottom: 12 }}>
              NO HAY RESULTADOS
            </div>
            <div>Intenta otra búsqueda o categoría.</div>
          </div>
        )}
      </div>
    </div>
  );
}
