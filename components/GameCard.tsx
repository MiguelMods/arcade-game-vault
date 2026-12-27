// Claude Touch This: library card with 3D tilt, ported from the prototype
"use client";

import Link from "next/link";
import { type MouseEvent, useLayoutEffect, useRef } from "react";
import type { Game } from "@/lib/games";

export function GameCard({ game }: { game: Game }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const href = `/juego/${game.id}`;
  const buttonColor = game.color === "magenta" || game.color === "yellow" ? ` ${game.color}` : "";

  // The page is hidden, not unmounted, on navigation: drop the tilt left by the click
  useLayoutEffect(() => {
    const card = cardRef.current;
    return () => {
      if (card) card.style.transform = "";
    };
  }, []);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `translateY(-6px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg)`;
  };

  const handleMouseLeave = (event: MouseEvent<HTMLDivElement>) => {
    event.currentTarget.style.transform = "";
  };

  return (
    <div ref={cardRef} className="card" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
      <div className="cover">
        <div className={"cover-bg " + game.cover}></div>
        <div className="label">{game.cat}</div>
      </div>
      <div className="meta">
        <div className="title">
          {/* The ::after layer covers the card, so all of it is clickable without nesting links */}
          <Link href={href} className="after:absolute after:inset-0 after:z-[3] after:content-['']">
            {game.title}
          </Link>
        </div>
        <div className="desc">{game.short}</div>
        <div className="row">
          <div className="score-badge">
            <span>MEJOR PUNTUACIÓN</span>
            <b>{game.best.toLocaleString("es-ES")}</b>
          </div>
          <Link href={href} className={`btn z-[4]${buttonColor}`} aria-label={`JUGAR ${game.title}`}>
            JUGAR
          </Link>
        </div>
      </div>
    </div>
  );
}
