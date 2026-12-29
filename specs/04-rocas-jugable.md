# SPEC 04 — ROCAS jugable

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-29
> **Objetivo:** Hacer jugable ROCAS en `/juego/rocas/jugar`, portando a TypeScript la jugabilidad de `.resources/initial games/02-asteroids/game.js`.

## Por qué existe este spec

ROCAS es el primer juego real del catálogo. Hasta hoy, el reproductor sube la puntuación con un temporizador. Este spec conecta un juego verdadero al reproductor, sin cambiar los otros siete.

## Alcance

**Dentro:**

- Motor del juego en TypeScript, con las reglas de `game.js`: nave, rocas que se parten, niveles, 3 vidas, invencibilidad al reaparecer y disparo triple.
- Puntuación, vidas y nivel reales en el HUD del reproductor.
- Pantalla de inicio con los controles y el botón JUGAR.
- Controles de teclado y botones táctiles.
- Pausa con botón, con `P` o `Escape`, y automática al perder el foco.
- Fin del juego con el modal actual, que guarda la puntuación real en `av_scores`.
- Aspecto propio de ROCAS, con los colores neón del sitio.
- Descripción de ROCAS corregida: sin OVNIs y con el disparo triple.

**Fuera de alcance (para futuros specs):**

- OVNIs u otros enemigos.
- Mostrar puntuaciones reales en el detalle, en el Salón o en el reproductor.
- Sonido y música.
- Hacer jugables los otros siete juegos.
- Contenedor genérico para varios juegos, iframe y carga de juegos externos.
- Mando (gamepad) y cambio de teclas.
- Diseño para celular en horizontal.

## Modelo de datos

No se guarda nada nuevo. Las partidas usan `saveScore()` y la clave `av_scores` tal como están. Solo aparecen tipos en memoria:

```ts
// lib/rocas.ts
export const ROCAS_WIDTH = 800;
export const ROCAS_HEIGHT = 600;

export type RocasInput = {
  left: boolean;
  right: boolean;
  thrust: boolean;
};

export type RocasStats = {
  score: number;
  lives: number;
  level: number;
  isOver: boolean;
};

export type RocasColors = {
  ship: string;
  rock: string;
  bullet: string;
  powerUp: string;
  flame: string;
};
```

```ts
// components/GamePlayer.tsx
type PlayerPhase = "ready" | "playing" | "paused" | "over";
```

Convenciones:

- `lib/rocas.ts` exporta la clase `RocasGame`, con `update(dt, input)`, `shoot()`, `draw(ctx, colors)` y `stats`. No importa React ni toca `window`, `document` o `localStorage`.
- Cada partida es una instancia nueva de `RocasGame`. No hay estado global.
- Coordenadas: origen arriba a la izquierda, en un espacio fijo de 800×600.
- Velocidades en unidades por segundo. `dt` va en segundos y tiene un tope de 0.05.
- El juego solo avisa al HUD cuando cambia un valor de `RocasStats`, no en cada cuadro.

Reglas que se conservan de `game.js`:

| Regla                   | Valor                                                               |
| ----------------------- | ------------------------------------------------------------------- |
| Vidas                   | 3                                                                   |
| Puntos                  | Grande 20, mediana 50, pequeña 100                                  |
| División                | Grande en 2 medianas, mediana en 2 pequeñas                         |
| Rocas grandes por nivel | 4 en el nivel 1; después, 3 más el número de nivel                  |
| Invencibilidad          | 3 s al empezar, al reaparecer y al subir de nivel                   |
| Reaparición             | 2 s después de perder una vida                                      |
| Disparo                 | Uno por pulsación, con 0.2 s de espera entre disparos               |
| Disparo triple          | 5 s; la cápsula desaparece a los 12 s                               |
| Aparición de la cápsula | Una por nivel: 15 % por roca destruida, segura en la quinta         |
| Bordes                  | Nave, rocas, balas y cápsula salen por un lado y entran por el otro |

Colores, leídos de las variables de `:root` en `app/globals.css`:

| Elemento             | Variable    |
| -------------------- | ----------- |
| Nave                 | `--cyan`    |
| Rocas y explosiones  | `--yellow`  |
| Balas y propulsor    | `--magenta` |
| Cápsula y aviso `3X` | `--green`   |

Controles:

| Acción          | Teclado        | Táctil    |
| --------------- | -------------- | --------- |
| Girar           | `←` `→`        | `◀` `▶`   |
| Propulsar       | `↑`            | PROPULSAR |
| Disparar        | `Espacio`      | DISPARAR  |
| Pausar/reanudar | `P` o `Escape` | PAUSA     |

## Plan de implementación

Antes de escribir código, leer `guides/preserving-ui-state.md` en `node_modules/next/dist/docs/app/`. Invocar `frontend-design` antes de los pasos 3 y 6. Los pasos 1 y 2 superan las 50 líneas porque portan un archivo existente.

1. **Motor: objetos.** Crear `lib/rocas.ts` con los tipos, las constantes y las clases de nave, bala, roca, partícula y cápsula. El frenado de la nave pasa a depender de `dt`, con `0.987 ** (dt * 60)`. Prueba: el chequeo de tipos pasa.
2. **Motor: partida.** Agregar `RocasGame` con colisiones, puntos, vidas, niveles y fin. El HUD y el texto GAME OVER de `game.js` no se portan; en el canvas solo queda el aviso `3X` con el tiempo restante. Prueba: el chequeo de tipos pasa.
3. **Canvas y teclado.** Crear `components/RocasGame.tsx`, un Client Component con el canvas, el ciclo `requestAnimationFrame` y el teclado. Montarlo en `components/GamePlayer.tsx` solo cuando `game.id === "rocas"`, en lugar de `.game-arena`. Conectar puntuación, vidas y nivel al HUD, y el fin de la partida al modal. El temporizador simulado no corre en ROCAS. Prueba: `/juego/rocas/jugar` se juega con teclado, y `/juego/caida/jugar` sigue igual.
4. **Pantalla de inicio.** Reemplazar `paused` y `over` por `PlayerPhase`. ROCAS empieza en `ready`, con los controles y el botón JUGAR; los demás empiezan en `playing`. En `ready`, PAUSA y FIN están deshabilitados. JUGAR DE NUEVO va directo a `playing`. Prueba: nada se mueve hasta pulsar JUGAR.
5. **Pausa y foco.** Agregar `P`, `Escape` y la pausa automática con `blur` y `visibilitychange`. Al pausar, soltar todas las teclas. Al empezar o reanudar, llevar el foco a la pantalla del juego. Al salir de la ruta, cancelar el ciclo y volver a `ready`. Prueba: cambiar de pestaña deja la partida EN PAUSA.
6. **Táctil y tamaño.** Agregar los cuatro botones debajo de la pantalla CRT, visibles con `@media (any-pointer: coarse)`, con Pointer Events y `touch-action: none`. Limitar el ancho del CRT de ROCAS según el alto de la ventana, y reducir su relleno en celulares. Prueba: en un celular emulado se puede propulsar y disparar a la vez.
7. **Textos.** En `lib/games.ts`, cambiar el final de `long` de ROCAS: la frase de los OVNIs pasa a ser "Atrapa la cápsula 3X y dispara triple durante unos segundos." Prueba: `/juego/rocas` ya no menciona OVNIs.
8. **Documentación.** Actualizar en `CLAUDE.md` la frase que dice que ningún juego es jugable, y agregar `lib/rocas.ts`, `components/RocasGame.tsx` y este spec. Actualizar el comentario inicial de `components/GamePlayer.tsx`. Prueba: ambos dicen que ROCAS es jugable y que los otros siete son simulados.

## Criterios de aceptación

**General**

- [x] `npm run build` termina sin errores.
- [x] `npx eslint app components lib` termina sin errores.
- [x] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [x] `/juego/rocas/jugar` no muestra errores en la consola durante una partida completa.
- [x] Ningún archivo de la app importa algo de `.resources/`.
- [x] `package.json` no tiene dependencias nuevas.
- [x] Los otros siete juegos siguen simulados: su puntuación sube sola, y PAUSA y FIN funcionan.

**Inicio**

- [x] Al entrar se ven los controles y el botón JUGAR, con 0 puntos, 3 vidas y nivel 01.
- [x] Antes de pulsar JUGAR, nada se mueve, y PAUSA y FIN están deshabilitados.
- [x] JUGAR se puede activar solo con teclado, y después las flechas mueven la nave sin otro clic.

**Partida**

- [x] Las flechas giran y propulsan la nave, y no desplazan la página.
- [x] Cada pulsación de `Espacio` lanza un disparo; mantenerla no lanza más.
- [x] Destruir una roca suma 20, 50 o 100 puntos en el HUD, según su tamaño.
- [x] Una roca grande se parte en 2 medianas, una mediana en 2 pequeñas, y una pequeña desaparece.
- [x] La nave que sale por un borde entra por el opuesto.
- [x] Un choque quita un corazón del HUD, y la nave reaparece parpadeando en el centro.
- [x] Al destruir todas las rocas, el nivel sube a 02 y aparecen 5 rocas grandes.
- [x] Al tocar la cápsula, cada disparo lanza 3 balas durante 5 segundos, con el tiempo a la vista.
- [x] La nave recorre la misma distancia por segundo en pantallas de 60 Hz y de 144 Hz, con un margen del 5 %.

**Pausa**

- [x] PAUSA, `P` y `Escape` detienen el juego y muestran EN PAUSA; repetir la acción lo reanuda.
- [x] Cambiar de pestaña o de ventana durante la partida la deja EN PAUSA.
- [x] Al volver a la pestaña, el juego sigue en pausa hasta reanudarlo.
- [x] Soltar una tecla mientras está en pausa no la deja pegada al reanudar.
- [x] El tiempo del disparo triple no avanza en pausa.

**Fin**

- [x] Perder la tercera vida abre FIN DEL JUEGO con la misma puntuación del HUD.
- [x] FIN abre el mismo modal con la puntuación del momento.
- [x] GUARDAR PUNTUACIÓN agrega a `av_scores` una entrada con `game: "rocas"` y esa puntuación.
- [x] Con el modal abierto se pueden escribir las letras `P` y espacios en el nombre, sin efecto en el juego.
- [x] JUGAR DE NUEVO empieza otra partida con 0 puntos, 3 vidas y nivel 01.
- [x] Salir con SALIR a mitad de partida y volver muestra la pantalla de inicio.

**Táctil y tamaño**

- [x] En un dispositivo táctil se ven los cuatro botones; en uno solo con ratón, no.
- [x] Mantener PROPULSAR y tocar DISPARAR funciona a la vez.
- [x] Mantener un botón no desplaza la página, no hace zoom y no abre el menú contextual.
- [x] A 375 px de ancho, la pantalla no tiene scroll horizontal, y el juego y los cuatro botones caben juntos en 667 px de alto.
- [x] A 1366×768, la pantalla del juego cabe completa en la ventana.

**Textos**

- [x] `/juego/rocas` no menciona OVNIs y sí la cápsula 3X.

## Decisiones

- **Sí:** usar la ficha ROCAS. **No:** una ficha nueva, porque habría dos juegos casi iguales.
- **Sí:** nombre, textos y colores propios de Arcade Vault. **No:** el nombre ni el aspecto en blanco y negro del archivo de origen.
- **Sí:** portar a TypeScript. **No:** iframe con el original, porque igual habría que editarlo para la pausa, los puntos y el fin.
- **Sí:** motor separado de React. Se puede leer y cambiar sin tocar la pantalla.
- **Sí:** comparar `game.id === "rocas"` en el reproductor. **No:** un registro de juegos, porque solo hay uno real. Se decide cuando llegue el segundo.
- **Sí:** teclado y táctil. La ficha ya anuncia ambos.
- **Sí:** pantalla de inicio. **No:** arranque inmediato, porque el jugador no conoce los controles.
- **Sí:** pausa automática. Las flechas dejan de llegar al juego cuando la ventana pierde el foco.
- **Sí:** solo guardar la puntuación. **No:** mezclarla en las tablas, porque toca más pantallas y va en otro spec.
- **Sí:** corregir el texto. **No:** agregar OVNIs, porque son un enemigo nuevo por diseñar.
- **Sí:** frenado según `dt`. En `game.js` se aplica por cuadro, y la nave frena más en pantallas rápidas.
- **Sí:** cápsula verde. En `game.js` es cian, y aquí se confundiría con la nave.
- **Sí:** este spec reemplaza lo que el SPEC 01 dice sobre el reproductor simulado, solo para ROCAS. El SPEC 01 no se edita, porque ya está implementado.

## Riesgos

| Riesgo                                                                            | Mitigación                                                                              |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Next.js oculta la ruta sin desmontarla, y el ciclo sigue corriendo.               | Cancelar `requestAnimationFrame` y quitar los eventos en la limpieza del efecto.        |
| Actualizar React en cada cuadro vuelve lento el juego.                            | El motor vive en un `ref`; el estado solo cambia con puntos, vidas, nivel o fase.       |
| `Espacio` activa el botón PAUSA si tiene el foco.                                 | Llevar el foco al juego al empezar y reanudar. Si el foco está en un botón, no dispara. |
| El canvas se ve borroso en pantallas de alta densidad.                            | Escalar su resolución con `devicePixelRatio`, con tope de 2.                            |
| En un celular, la pantalla mide cerca de 300 px y la nave se ve muy pequeña.      | Reducir el relleno del CRT y probar en un celular real antes de cerrar el spec.         |
| `.resources/` está en `.gitignore`: otra copia del repositorio no trae `game.js`. | Las reglas y valores principales quedan en este spec. Portar desde esta computadora.    |

## Lo que **no** está en este spec

- OVNIs y otros enemigos.
- Puntuaciones reales en las tablas.
- Sonido.
- Los otros siete juegos.
- Contenedor genérico, iframe y juegos externos.
- Gamepad y celular en horizontal.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
