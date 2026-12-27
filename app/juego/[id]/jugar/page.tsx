// Claude Touch This: player screen for each game
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/GamePlayer";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map(({ id }) => ({ id }));
}

// params must be read inside Suspense to keep navigations instant
export default function PlayerPage({ params }: PageProps<"/juego/[id]/jugar">) {
  return (
    <Suspense fallback={null}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<PageProps<"/juego/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
