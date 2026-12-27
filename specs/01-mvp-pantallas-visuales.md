# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Borrador
> **Depende de:** Ninguno
> **Fecha:** 2026-12-27
> **Objetivo:** Portar a Next.js todas las pantallas del prototipo `.resources/templates/`, con su navegación y sus estados visuales, sin implementar ningún juego.

## Alcance

**Dentro:**

- Barra de navegación, menú móvil y pie de página, comunes a todas las rutas.
- Cinco pantallas, en estas rutas:

| Ruta                | Pantalla                 | Origen en `.resources/templates/` |
| ------------------- | ------------------------ | --------------------------------- |
| `/`                 | Biblioteca               | `biblioteca.jsx`                  |
| `/juego/[id]`       | Detalle del juego        | `detalle.jsx`                     |
| `/juego/[id]/jugar` | Reproductor simulado     | `reproductor.jsx`                 |
| `/acceso`           | Iniciar sesión / registro | `auth.jsx`                        |
| `/salon`            | Salón de la Fama         | `salon.jsx`                       |

- Página 404 con el tema neón. Es la única pantalla que no viene del prototipo.
- Datos de prueba: los 8 juegos, las categorías y las tablas falsas deterministas.
- Sesión falsa en `localStorage`. Acepta cualquier dato.
- Guardado de puntuaciones en `localStorage`.
- Enlaces y botones reales, usables con teclado.

**Fuera de alcance (para futuros specs):**

- Cualquier juego jugable, y el iframe o canvas que cargaría juegos externos.
- Autenticación real, validación de campos y backend.
- Login con Google y GitHub. Los botones se ven, pero no hacen nada.
- Mostrar las puntuaciones guardadas en las tablas.
- Extras del README que el prototipo no tiene: spinner pixel, texto tipo máquina de escribir y transiciones de página nuevas.
- Rediseño del tema. `app/globals.css` ya contiene los estilos del prototipo.

## Modelo de datos

```ts
// lib/games.ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string; // "bloque-buster"
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string; // CSS class of the cover art, e.g. "cover-bricks"
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;
  plays: string; // "12.4K"
};

// lib/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string };

// lib/session.ts
export type SessionUser = { name: string };
export type SavedScore = { game: string; score: number; name: string; at: number };
```

Convenciones:

- `lib/games.ts` exporta `GAMES`, `CATS` y `getGame(id)`. `CATS` incluye `"TODOS"` al inicio.
- `lib/scores.ts` exporta `seededScores(seed, count)`, con el mismo algoritmo del prototipo.
- Semillas: Detalle usa `id.length * 17 + 3` con 10 filas. Salón usa `id.length * 23 + 7` con 12 filas.
- `localStorage["av_user"]` guarda un `SessionUser`. La clave no existe si no hay sesión.
- `localStorage["av_scores"]` guarda un arreglo de `SavedScore`. `at` es `Date.now()`.
- El nombre de usuario va en mayúsculas, con máximo 10 caracteres. Vacío se vuelve `PLAYER1`.
- Los números se muestran con `toLocaleString("es-ES")`.

## Plan de implementación

Antes de cada paso, leer la guía correspondiente en `node_modules/next/dist/docs/`. Los estilos en línea del prototipo se portan tal cual.

1. **Datos.** Crear `lib/games.ts` y `lib/scores.ts` desde `data.jsx`. Prueba: el chequeo de tipos pasa.
2. **Sesión.** Crear `lib/session.ts` con `useSession()`, `signIn()`, `signOut()` y `saveScore()`. El hook usa `useSyncExternalStore`, con `null` como valor en el servidor. Las lecturas y escrituras toleran `localStorage` bloqueado o con JSON inválido. Prueba: el chequeo de tipos pasa.
3. **Marco común.** Crear `components/Nav.tsx` y `components/Footer.tsx`, y montarlos en `app/layout.tsx`. El enlace activo sale de `usePathname()`. "Biblioteca" también queda activa en `/juego/...`. Prueba: `/` muestra nav y pie, y el menú móvil abre y cierra.
4. **Biblioteca.** Crear `components/GameCard.tsx` y `components/Library.tsx`, y usarlos en `app/page.tsx` en lugar del hero temporal. La tarjeta completa y su botón JUGAR llevan a `/juego/[id]`, sin anidar un enlace dentro de otro. Prueba: buscar y filtrar cambia las tarjetas.
5. **Página 404.** Crear `app/not-found.tsx` con mensaje en español y el botón VOLVER AL VAULT. Prueba: `/xyz` la muestra.
6. **Detalle.** Crear `app/juego/[id]/page.tsx` con `generateStaticParams()` sobre `GAMES`, y `notFound()` si el id no existe. Prueba: `/juego/caida` se ve completa.
7. **Reproductor, HUD y CRT.** Crear `components/GamePlayer.tsx` y `app/juego/[id]/jugar/page.tsx`. Incluye escena CSS, timer de puntuación, PAUSA y SALIR. Prueba: la puntuación sube y PAUSA la detiene.
8. **Reproductor, fin de partida.** Agregar FIN, el modal FIN DEL JUEGO, el guardado y JUGAR DE NUEVO. Reiniciar el estado al salir de la pantalla. Prueba: guardar agrega un elemento a `av_scores`.
9. **Acceso.** Crear `components/AuthForm.tsx` y `app/acceso/page.tsx`. Al entrar navega a `/`. Reiniciar los campos al salir de la pantalla. Prueba: el nombre aparece en la nav.
10. **Salón.** Crear `components/HallOfFame.tsx` y `app/salon/page.tsx`, con pestañas, podio, tabla y la fila del usuario. Prueba: cambiar de pestaña cambia los datos.
11. **Documentación.** Actualizar `CLAUDE.md`: estado de las pantallas, carpetas `components/` y `lib/`, y el comando de lint. Prueba: ya no dice que faltan las pantallas.

## Criterios de aceptación

**General**

- [ ] `npm run build` termina sin errores.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [ ] Ninguna pantalla muestra errores en la consola, incluidos los de hidratación, con y sin sesión.
- [ ] Todo el texto visible está en español, salvo la marca y los textos literales del prototipo.
- [ ] A 375 px de ancho, ninguna pantalla tiene scroll horizontal.
- [ ] Ningún archivo de la app importa algo de `.resources/`.

**Navegación**

- [ ] "Biblioteca" aparece activa en `/`, `/juego/caida` y `/juego/caida/jugar`.
- [ ] "Salón de la Fama" aparece activa en `/salon`.
- [ ] Con 840 px o menos, el botón ≡ abre el panel. Tocar el fondo o un enlace lo cierra.
- [ ] Con solo teclado se puede ir de `/` al detalle de un juego y luego al reproductor.

**Biblioteca**

- [ ] Sin filtros se ven 8 tarjetas.
- [ ] El filtro ARCADE deja 4 tarjetas, SHOOTER deja 2, PUZZLE deja 1 y VERSUS deja 1.
- [ ] Buscar `zzz` muestra NO HAY RESULTADOS.
- [ ] Al volver desde un detalle con el botón atrás, la búsqueda y la categoría siguen puestas.

**Detalle**

- [ ] `/juego/caida` muestra portada, descripción, estadísticas y 10 puntuaciones.
- [ ] JUGAR AHORA lleva a `/juego/caida/jugar`, y VOLVER AL VAULT lleva a `/`.
- [ ] `/juego/xyz` y `/juego/xyz/jugar` muestran la página 404 con tema.

**Reproductor**

- [ ] La puntuación sube sola. PAUSA la detiene y muestra EN PAUSA. REANUDAR la continúa.
- [ ] FIN abre el modal con la puntuación final, y la puntuación deja de subir.
- [ ] GUARDAR PUNTUACIÓN agrega un elemento a `av_scores` y muestra PUNTUACIÓN GUARDADA.
- [ ] JUGAR DE NUEVO cierra el modal y reinicia puntuación, vidas y nivel.
- [ ] Salir y volver a entrar empieza una partida nueva, sin pausa ni modal.
- [ ] Sin sesión, el jugador se llama INVITADO.

**Acceso**

- [ ] CREAR CUENTA muestra el campo Correo electrónico, e INICIAR SESIÓN lo oculta.
- [ ] Entrar con usuario `px_kai` lleva a `/` y la nav muestra `PX_KAI`.
- [ ] Recargar conserva la sesión. Pulsar el nombre en la nav la cierra.
- [ ] JUGAR COMO INVITADO lleva a `/` sin sesión.
- [ ] Al volver a `/acceso`, los campos están vacíos.

**Salón de la Fama**

- [ ] Se ven 8 pestañas, el podio de 3 y una tabla de 12 filas.
- [ ] Con sesión aparece la fila TU MEJOR MARCA EN más el título del juego. Sin sesión no aparece.

## Decisiones

- **Sí:** el prototipo manda sobre el README. Los extras del README van en otros specs.
- **Sí:** sesión y puntuaciones en `localStorage`, con las claves del prototipo. Permite ver los estados con usuario.
- **No:** claves con versión. Son datos de prueba y se pueden perder sin daño.
- **Sí:** reproductor simulado con timer. Deja ver todos los estados sin hacer un juego.
- **Sí:** rutas reales en español y anidadas. Reemplazan el `location.hash` del prototipo.
- **Sí:** `components/` y `lib/` en la raíz, importados con `@/`. **No:** carpetas privadas dentro de `app/`.
- **Sí:** partida nueva y formulario vacío al volver. Next.js conserva el estado de las rutas ocultas, así que hay que reiniciarlo a mano.
- **Sí:** Biblioteca y Salón conservan su estado. Es el comportamiento normal de Next.js y ayuda al usuario.
- **Sí:** 404 con tema. **No:** redirigir a `/`, porque oculta el error.
- **Sí:** `<Link>`, `<button>` y etiquetas unidas a sus campos. **No:** copiar los `<div onClick>`, porque no sirven con teclado.
- **Sí:** el nivel se calcula como `1 + Math.floor(score / 2500)`. El prototipo lo sube dentro de un efecto y a veces salta o repite niveles.
- **Sí:** las clases CSS existentes se usan sin cambios. Solo se agregan reglas si un enlace real no se ve igual que el elemento original.

## Riesgos

| Riesgo                                                              | Mitigación                                                                                                     |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| El servidor no conoce `av_user`, y eso puede romper la hidratación. | `useSyncExternalStore` con valor `null` en el servidor. El nombre aparece después de hidratar.                 |
| `localStorage` bloqueado o con datos inválidos.                     | Leer y escribir con `try/catch`. La app sigue, sin guardar.                                                    |
| `cacheComponents` cambia cómo se leen los `params`.                 | `generateStaticParams()` con los 8 ids. Seguir `dynamic-routes.md` y `optimizing-prefetching.md`.              |
| Un id inexistente puede responder con estado HTTP 200.              | Se acepta. El criterio es que se vea la página 404.                                                            |
| Un enlace no hereda el aspecto del `<div>` original.                | Comparar cada pantalla con `Arcade Vault.html` abierto al lado.                                                |

## Lo que **no** está en este spec

- Juegos jugables, iframe o canvas.
- Autenticación real, backend y login social.
- Puntuaciones guardadas dentro de las tablas.
- Spinner pixel, máquina de escribir y transiciones nuevas.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
