# SPEC 07 — Base para juegos y skill `add-game`

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 05, SPEC 06
> **Fecha:** 2027-01-01
> **Objetivo:** Dejar que un juego nuevo entre a la app, con leaderboard global real, agregando solo sus propios archivos y con la skill `add-game`.

## Por qué existe este spec

El reproductor solo conoce ROCAS, porque compara `game.id === "rocas"`. Las tablas de puntuaciones son inventadas, y la base solo acepta puntos de ROCAS. El SPEC 04 dejó el registro de juegos para cuando llegara el segundo juego real.

Este spec gana sobre el SPEC 04 en la estructura del reproductor. También gana sobre los SPEC 01 y 06 en las tablas globales de los juegos jugables.

**Requisito:** el SPEC 06 debe estar `Implementado` y en un commit antes de empezar, porque ambos tocan los mismos archivos.

## Alcance

**Dentro:**

- Contrato común para los motores de juego.
- Registro de juegos jugables, con ROCAS como primera entrada.
- Reproductor, teclado, pantalla de inicio y botones táctiles que leen el registro.
- Tabla `playable_games` y función `get_leaderboard` en Supabase.
- Leaderboard real en `/juego/[id]` y `/salon`, solo para juegos jugables.
- Revisión de la skill `add-game`, que ya existe, contra el código real.

**Fuera de alcance (para futuros specs):**

- Hacer jugable un segundo juego. Lo hace `/add-game`.
- Sonido, música, sprites y control con mouse o gamepad.
- Puntuaciones reales en las tarjetas de la biblioteca y en la portada.
- Contador real de partidas.
- Protección contra puntuaciones inventadas, y página para borrarlas.
- Tablas por día o por semana, y paginación.
- Iframe y carga de juegos externos.

## Modelo de datos

**Contrato de motor**

```ts
// lib/gameEngine.ts
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

export type GameStats = {
  score: number;
  /** null when the game has no lives */
  lives: number | null;
  level: number;
  isOver: boolean;
};

export type GameColors = Record<"cyan" | "magenta" | "yellow" | "green" | "ink", string>;

export interface GameEngine {
  /** A new object only when a value changes */
  readonly stats: GameStats;
  update(dt: number, held: ReadonlySet<string>): void;
  press(actionId: string): void;
  draw(ctx: CanvasRenderingContext2D, colors: GameColors): void;
}

export type ArrowDirection = "up" | "right" | "down" | "left";

export type GameAction = {
  id: string;
  /** KeyboardEvent.code values */
  keys: string[];
  /** Start screen and accessible name, in Spanish */
  label: string;
  /** Key shown on the start screen */
  hint: { arrow: ArrowDirection } | { text: string };
  /** Touch button: an arrow or a short word */
  touch: { arrow: ArrowDirection } | { text: string };
};

export type GameDefinition = {
  actions: GameAction[];
  createEngine: () => GameEngine;
};
```

```ts
// lib/playableGames.ts
export function getPlayableGame(id: string): GameDefinition | undefined;
```

Convenciones:

- Todo motor dibuja en 800×600. Un juego vertical centra su tablero y usa los lados para lo demás.
- Al bajar una tecla o botón se llama `press` una sola vez. Mientras siga abajo, su acción está en `held`.
- Si una acción se repite al mantenerla, como mover una pieza, el motor calcula la repetición con `held` y `dt`.
- De 2 a 6 acciones por juego. `KeyP` y `Escape` quedan reservadas para la pausa.
- `dt` va en segundos. Cada motor le pone un tope de 0.05.
- Un motor no importa React ni toca `window`, `document` o `localStorage`.
- Cada juego vive en `lib/`, en un archivo camelCase: `bloque-buster` va en `lib/bloqueBuster.ts`. Su `id` es el mismo en `lib/games.ts`, en el registro y en la base.
- La puntuación es un entero de 0 a 9 999 999, y más siempre es mejor.

**Base de datos**

```sql
-- supabase/migrations/<timestamp>_create_leaderboard.sql
create table public.playable_games (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

-- No grants on purpose: only the foreign key reads it
alter table public.playable_games enable row level security;
revoke all on table public.playable_games from anon, authenticated;

insert into public.playable_games (id) values ('rocas');

alter table public.scores drop constraint scores_game_id_check;
alter table public.scores
  add constraint scores_game_id_fkey foreign key (game_id) references public.playable_games (id);

create index scores_game_user_score_idx
  on public.scores (game_id, user_id, score desc, created_at);

-- Public on purpose: one row per player, without user_id or role
create function public.get_leaderboard(target_game_id text, max_rows integer default 10)
returns table (rank_number bigint, player_name text, score integer, achieved_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  with best as (
    select distinct on (s.user_id) s.user_id, s.score, s.created_at
    from public.scores s
    where s.game_id = target_game_id
    order by s.user_id, s.score desc, s.created_at
  )
  select row_number() over (order by b.score desc, b.created_at, p.player_name),
         p.player_name, b.score, b.created_at
  from best b
  join public.profiles p on p.id = b.user_id
  order by 1
  limit least(greatest(coalesce(max_rows, 10), 1), 50);
$$;
revoke execute on function public.get_leaderboard(text, integer) from public;
grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;
```

Un juego nuevo solo necesita otra migración con un `insert` en `playable_games`.

**Archivos**

| Archivo                            | Cambio                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `lib/gameEngine.ts`                | Nuevo. Contrato de motor.                                                    |
| `lib/playableGames.ts`             | Nuevo. Registro.                                                             |
| `lib/rocas.ts`                     | Se adapta al contrato y exporta su definición. Las reglas no cambian.        |
| `components/GameCanvas.tsx`        | Reemplaza a `components/RocasGame.tsx`.                                      |
| `components/GamePlayer.tsx`        | Usa el registro en lugar de `isRocas`.                                       |
| `components/Leaderboard.tsx`       | Nuevo. Tabla y mejor marca global del detalle.                               |
| `lib/playerScores.ts`              | Agrega `getLeaderboard(gameId, maxRows)`.                                    |
| `app/juego/[id]/page.tsx`          | Muestra el leaderboard real en juegos jugables.                              |
| `components/HallOfFame.tsx`        | Podio y tabla reales en juegos jugables.                                     |
| `app/globals.css`                  | `rocas-*` pasa a `game-*`, y estados nuevos del leaderboard.                 |
| `lib/supabase/database.types.ts`   | Se genera otra vez.                                                          |
| `.claude/skills/add-game/SKILL.md` | Ya existe. Se ajusta si el código final difiere de este spec.                |
| `CLAUDE.md`                        | Contrato, registro, leaderboard y skill.                                     |

## Pantallas y estados

**Reproductor:** si `lives` es `null`, el HUD no muestra Vidas. Los juegos sin definición siguen simulados.

**Leaderboard en `/juego/[id]`, juego jugable**

| Caso            | Tabla                                                 | Mejor global |
| --------------- | ----------------------------------------------------- | ------------ |
| Cargando        | Espacio reservado, sin nombres                        | `—`          |
| Con marcas      | Hasta 10 jugadores: posición, nombre, fecha y puntos  | Primer lugar |
| Sin marcas      | "AÚN NO HAY MARCAS. SÉ EL PRIMERO."                   | `—`          |
| Error al leer   | "No se pudo cargar la tabla."                         | `—`          |

**`/salon`, juego jugable**

- Los mismos cuatro casos, con hasta 12 jugadores.
- El podio muestra solo los lugares que existen. Sin marcas, no hay podio.
- Tu fila propia muestra tu posición si estás entre los 12. Si no, sigue con `—`.

Los juegos simulados conservan `seededScores` en ambas pantallas.

## La skill `add-game`

Vive en `.claude/skills/add-game/SKILL.md`, y ese archivo es la única fuente de sus pasos. Se creó antes que esta base. La pueden activar el usuario, con `/add-game`, y Claude, cuando se le pide agregar un juego.

Lo que este spec le garantiza:

- Un juego se registra en `lib/`, `lib/playableGames.ts`, `lib/games.ts`, `app/globals.css` si la ficha es nueva, una migración y `CLAUDE.md`.
- Ruta, HUD, pantalla de inicio, botones táctiles, pausa, guardar y leaderboard salen del registro.
- Si falta `lib/playableGames.ts`, la skill puede escribir el spec del juego, pero no lo programa.

## Plan de implementación

Antes de escribir código, leer `guides/preserving-ui-state.md` en `node_modules/next/dist/docs/app/`. Invocar `supabase` y `supabase-postgres-best-practices` antes del paso 4, y `frontend-design` antes de los pasos 3, 6 y 7.

1. **Contrato.** Crear `lib/gameEngine.ts`. Prueba: el chequeo de tipos pasa.
2. **ROCAS y registro.** Adaptar `RocasGame` a `GameEngine`, con las acciones `left`, `right`, `thrust` y `shoot`. Crear `lib/playableGames.ts`. Ajustar `RocasGame.tsx` lo mínimo para que siga funcionando. Prueba: ROCAS se juega igual.
3. **Reproductor.** Convertir `RocasGame.tsx` en `GameCanvas.tsx`, cambiar `isRocas` por el registro y renombrar las clases CSS. Los controles de inicio y los botones táctiles salen de `actions`. Prueba: ROCAS se ve y se juega igual, y RANARIA sigue simulado.
4. **Base de datos.** Crear la migración con el SQL de este spec. Revisar con `--dry-run`, pedir el visto bueno del usuario, aplicar y generar los tipos. Prueba: guardar una partida de ROCAS sigue funcionando.
5. **Lectura.** Agregar `getLeaderboard` a `lib/playerScores.ts`, con el mismo límite de tiempo y manejo de errores que `getBestScore`. Prueba: el chequeo de tipos pasa.
6. **Detalle.** Crear `components/Leaderboard.tsx` y usarlo en `/juego/[id]`. Carga en el navegador y vuelve a leer cada vez que la pantalla se muestra. Prueba: una marca nueva aparece al volver de jugar.
7. **Salón.** Conectar podio, tabla y fila propia. Ignorar respuestas de un juego que ya no está elegido. Prueba: ROCAS muestra datos reales, y CAÍDA, simulados.
8. **Skill y documentación.** Comparar `.claude/skills/add-game/SKILL.md` con el código final y corregir lo que difiera. Actualizar `CLAUDE.md`. Prueba: cada archivo y nombre que cita la skill existe.

## Criterios de aceptación

**General**

- [ ] `npm run build` termina sin errores, también sin las variables de Supabase.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [ ] `package.json` no tiene dependencias nuevas.
- [ ] Buscar `"rocas"` en `components` no da resultados.

**Reproductor**

- [ ] ROCAS conserva sus teclas, botones táctiles, puntos, vidas, niveles y disparo triple.
- [ ] Mantener `Espacio` lanza un solo disparo.
- [ ] `P`, `Escape` y cambiar de pestaña pausan ROCAS; ninguna tecla queda pegada al reanudar.
- [ ] En táctil, mantener PROPULSAR y tocar DISPARAR funciona a la vez.
- [ ] A 375×667, el juego y los botones táctiles caben juntos, sin scroll horizontal.
- [ ] Los otros siete juegos siguen simulados y sin guardar puntuaciones.

**Base de datos**

- [ ] Las puntuaciones de ROCAS guardadas antes de la migración siguen ahí.
- [ ] Guardar un juego que no está en `playable_games` falla con `23503`.
- [ ] Sin sesión, leer `profiles`, `scores` o `playable_games` devuelve `42501`.
- [ ] Sin sesión, `get_leaderboard` responde y no incluye `user_id` ni rol.
- [ ] Con 0 o 1000 en `max_rows`, la función devuelve como máximo 1 y 50 filas.

**Leaderboard**

- [ ] Un jugador con varias partidas aparece una sola vez, con su puntuación más alta.
- [ ] Con dos cuentas, el orden es de mayor a menor; un empate lo gana quien llegó primero.
- [ ] Un invitado ve la tabla de ROCAS en `/juego/rocas` y en `/salon`.
- [ ] Después de guardar una partida, `/juego/rocas` muestra la marca sin recargar.
- [ ] "Mejor global" de ROCAS coincide con el primer lugar de la tabla.
- [ ] Con 0, 1 y 2 jugadores, `/salon` no falla ni muestra lugares vacíos.
- [ ] Sin conexión, ambas pantallas muestran "No se pudo cargar la tabla."
- [ ] `/juego/rocas` y `/salon` no tienen scroll horizontal a 375 px.

**Skill**

- [ ] `add-game` aparece en la lista de skills, y cada archivo y nombre que cita existe.
- [ ] Sin `lib/playableGames.ts`, no escribe código de juegos.
- [ ] Con cambios sin commit, se detiene antes de escribir archivos.
- [ ] `/add-game tetris` encuentra `03-tetris`, propone CAÍDA y se detiene en el spec hasta recibir el visto bueno.

## Decisiones

- **Sí:** registro de juegos. Ya viene un segundo juego real.
- **Sí:** un espacio fijo de 800×600 para todos. **No:** un tamaño por juego, porque el CRT y los botones táctiles ya están ajustados a 4:3.
- **Sí:** `press` y `held` para todas las acciones. **No:** tipos distintos de botón, porque cada motor sabe cuál necesita.
- **Sí:** tabla `playable_games`. **No:** repetir un `check` con todos los juegos en cada migración, porque es fácil olvidar uno.
- **No:** mover el catálogo completo a la base. Los textos y portadas siguen en `lib/games.ts`.
- **Sí:** función `get_leaderboard`. **No:** abrir `profiles` y `scores` con RLS, porque expondría los roles y todas las partidas.
- **Sí:** una fila por jugador. **No:** todas las partidas, porque una persona podría llenar la tabla.
- **Sí:** leer desde el navegador. La tabla se actualiza al volver de jugar y no hay caché que limpiar.
- **Sí:** seguir con datos simulados en juegos simulados. Una tabla vacía en siete juegos se vería rota.
- **Sí:** tabla global real, aunque se puedan enviar puntuaciones falsas. `CLAUDE.md` y el SPEC 06 piden resolverlo antes; este spec acepta el riesgo por ahora, y el paso 8 actualiza esa frase de `CLAUDE.md`.
- **Sí:** Claude también puede activar la skill. El visto bueno del spec evita que programe sin permiso.
- **Sí:** `add-game` con sus propios pasos. **No:** llamar a `/spec` y `/spec-impl`, porque solo el usuario puede lanzarlos.
- **Sí:** un juego por vez. Cada uno tiene su spec y su rama.

## Riesgos

| Riesgo                                                                  | Mitigación                                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Alguien con cuenta envía una puntuación falsa, y ahora todos la ven.    | Se acepta por ahora. Se borra a mano desde el panel. Resolverlo antes de abrir al público. |
| El nombre de cada jugador con marca se vuelve público.                  | Es el propósito de la tabla. Nunca se publican correo, `user_id` ni rol.                 |
| El cambio de estructura rompe ROCAS.                                    | Los pasos 2 y 3 se prueban por separado, antes de tocar la base.                         |
| La tarjeta de ROCAS muestra una marca inventada, distinta de la real.   | Se acepta hasta el spec de puntuaciones reales en la biblioteca y la portada.            |
| El revisor de Supabase avisa sobre la función pública.                  | Aviso esperado. La función solo devuelve cuatro columnas y tiene un límite de filas.     |
| El registro carga todos los motores en el reproductor.                  | Son archivos pequeños. Cargarlos por separado cuando pesen de verdad.                    |

## Lo que **no** está en este spec

- El segundo juego jugable.
- Sonido, sprites, mouse y gamepad.
- Puntuaciones reales en la biblioteca y la portada.
- Protección contra trampas.
- Tablas por periodo y paginación.
- Iframe y juegos externos.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec from the approved /add-game plan -->
