# SPEC 02 — Páginas Inicio y Acerca de

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-27
> **Objetivo:** Portar a Next.js las páginas Inicio y Acerca de del prototipo `.resources/home-about/`, con Inicio en `/` y la Biblioteca movida a `/biblioteca`.

## Alcance

**Dentro:**

- Estas rutas:

| Ruta          | Pantalla                         | Origen en `.resources/home-about/` |
| ------------- | -------------------------------- | ---------------------------------- |
| `/`           | Inicio (landing)                 | `home.jsx`                         |
| `/acerca`     | Acerca de y contacto             | `about.jsx`                        |
| `/biblioteca` | Biblioteca, sin cambios visuales | Ya existe, hoy en `/`              |

- Cuatro enlaces en la nav y en el menú móvil: Inicio, Biblioteca, Salón de la Fama y Acerca de.
- Los enlaces que hoy regresan a la Biblioteca en `/` pasan a `/biblioteca`.
- Formulario de contacto simulado, con mensaje de error y terminal de éxito.
- `/acceso?modo=registro` abre el formulario en la pestaña CREAR CUENTA.
- Estilos de Inicio, Acerca de, Actividad y Precios en `app/globals.css`.
- Contenido visible sin JavaScript y con movimiento reducido, en las dos páginas nuevas.

**Fuera de alcance (para futuros specs):**

- Envío o guardado real de los mensajes de contacto.
- Estadísticas, puntuaciones recientes y top de jugadores con datos reales.
- El GAMEPAD con temas que trae `styles.css`.
- Movimiento reducido en las pantallas del SPEC 01.
- Redirección desde `/` para quien tenga guardada la Biblioteca.

## Modelo de datos

No se guarda nada nuevo en `localStorage`. Solo aparecen datos de prueba fijos:

```ts
// lib/activity.ts
import type { Game } from "@/lib/games";

export type RecentScore = {
  player: string;
  game: string; // display name: "Caída"
  score: number;
  time: string; // "hace 2 min"
  color: Game["color"];
};

export type TopPlayer = { rank: number; player: string; score: number };
```

Convenciones:

- `lib/activity.ts` exporta `RECENT_SCORES` (7 filas) y `TOP_PLAYERS` (5 filas), con los valores de `home.jsx`.
- Las tarjetas de juegos salen de `GAMES.slice(0, 6)`.
- El número de juegos es `GAMES.length`, sin el `+`. Hoy muestra `8`.
- Los números se muestran con `toLocaleString("es-ES")`.
- `modo` es el único parámetro nuevo de URL. Solo `registro` tiene efecto; cualquier otro valor abre INICIAR SESIÓN.

## Plan de implementación

Antes de cada paso, leer la guía correspondiente en `node_modules/next/dist/docs/`. Los textos y estilos en línea del prototipo se portan tal cual, salvo lo que diga este spec.

1. **Mover la Biblioteca.** Crear `app/biblioteca/page.tsx` con `<Library />`. Cambiar `/` por `/biblioteca` en `app/juego/[id]/page.tsx`, `app/not-found.tsx`, `components/AuthForm.tsx`, `components/GamePlayer.tsx` y `components/HallOfFame.tsx`. En `components/Nav.tsx`, cambiar solo el enlace Biblioteca y su estado activo; el logo sigue en `/`. Por ahora `/` también muestra la Biblioteca. Prueba: VOLVER AL VAULT lleva a `/biblioteca`.
2. **Estilos de Inicio.** Copiar a `app/globals.css`, dentro de `@layer components`, los bloques HOME PAGE, ACTIVITY y PRICING de `styles.css`. Renombrar el keyframe `bounce` a `arrowBounce`. Prueba: `npm run build` pasa y las pantallas actuales se ven igual.
3. **Aparición al hacer scroll.** Crear `components/Reveal.tsx`, un Client Component que agrega la clase `in` con `IntersectionObserver` (umbral 0.12). La regla que oculta `.reveal` solo aplica dentro de `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`. Prueba: el chequeo de tipos pasa.
4. **Inicio, primera parte.** Crear `components/PixelIcons.tsx` con las siluetas y los iconos de Inicio. Crear `components/Landing.tsx` como Server Component, con el hero y las secciones 01 y 02. Usarlo en `app/page.tsx`. Cada tarjeta pequeña es un solo `<Link>` a `/juego/[id]`. Prueba: `/` muestra la landing y EXPLORAR JUEGOS lleva a `/biblioteca`.
5. **Inicio, segunda parte.** Crear `lib/activity.ts`. Agregar a `components/Landing.tsx` las estadísticas, Actividad en vivo, Precios y el cierre. Prueba: VER SALÓN lleva a `/salon`.
6. **Registro directo.** `app/acceso/page.tsx` lee `searchParams` dentro de `<Suspense>` y pasa `initialTab` a `AuthForm`. El formulario se reinicia a `initialTab` al salir, y usa `key` para cambiar de modo sin salir de la ruta. CREAR CUENTA y EMPEZAR GRATIS enlazan a `/acceso?modo=registro`. Prueba: ambos abren la pestaña CREAR CUENTA.
7. **Acerca de.** Copiar el bloque ABOUT PAGE a `app/globals.css`. Agregar sus iconos a `components/PixelIcons.tsx`. Crear `app/acerca/page.tsx` como Server Component, con la misión, los tres destacados, el divisor y la introducción de contacto. Prueba: `/acerca` se ve completa, aún sin formulario.
8. **Contacto.** Crear `components/ContactForm.tsx` y montarlo en `app/acerca/page.tsx`. Incluye etiquetas unidas a sus campos, `noValidate`, sacudida, error, terminal de éxito y ENVIAR OTRO MENSAJE. Reiniciar todo al salir de la pantalla. Prueba: enviar vacío muestra el error; enviar completo muestra la terminal.
9. **Navegación.** Agregar Inicio y Acerca de a la nav y al menú móvil, en el orden del prototipo. Prueba: cada enlace queda activo en su ruta.
10. **Movimiento reducido.** Apagar las animaciones y transiciones de las clases nuevas con `prefers-reduced-motion: reduce`. `.tick-row` debe quedar con opacidad 1. Prueba: emular la preferencia en el navegador y ver todas las secciones quietas.
11. **Documentación.** Actualizar en `CLAUDE.md` la lista de rutas, `lib/activity.ts`, la referencia a este spec y las pantallas que reinician su estado. Prueba: ya no dice que la Biblioteca está en `/`.

## Criterios de aceptación

**General**

- [x] `npm run build` termina sin errores.
- [x] `npx eslint app components lib` termina sin errores.
- [x] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [x] `/`, `/biblioteca`, `/acerca` y `/acceso?modo=registro` no muestran errores en la consola, con y sin sesión.
- [x] A 375 px de ancho, `/`, `/biblioteca` y `/acerca` no tienen scroll horizontal.
- [x] A 841 px de ancho, la nav con cuatro enlaces no se desborda, con y sin sesión.
- [x] Ningún archivo de la app importa algo de `.resources/`.
- [x] `app/globals.css` no contiene estilos del GAMEPAD ni un keyframe llamado `bounce`.

**Navegación**

- [x] La nav y el menú móvil muestran Inicio, Biblioteca, Salón de la Fama y Acerca de, en ese orden.
- [x] Inicio aparece activo solo en `/`, y Acerca de solo en `/acerca`.
- [x] Biblioteca aparece activa en `/biblioteca`, `/juego/caida` y `/juego/caida/jugar`, y no en `/`.
- [x] El logo lleva a `/`.
- [x] VOLVER AL VAULT (detalle, 404 y modal de fin) y VOLVER A LA BIBLIOTECA (Salón) llevan a `/biblioteca`.
- [x] Entrar, crear cuenta y JUGAR COMO INVITADO en `/acceso` llevan a `/biblioteca`.
- [x] Al volver a `/biblioteca` desde un detalle con el botón atrás, la búsqueda y la categoría siguen puestas.

**Inicio**

- [x] Se ven, en orden: hero, sección 01, sección 02, estadísticas, sección 03, sección 04 y cierre.
- [x] La sección 02 muestra 6 juegos, y cada uno lleva a su detalle.
- [x] La estadística de juegos muestra `8`, no `12+`.
- [x] Últimas puntuaciones tiene 7 filas y Top jugadores tiene 5.
- [x] EXPLORAR JUEGOS, VER TODOS LOS JUEGOS e INSERTAR MONEDA llevan a `/biblioteca`.
- [x] VER SALÓN lleva a `/salon`.
- [x] Todos los botones y tarjetas se alcanzan y activan solo con teclado.

**Acceso**

- [x] CREAR CUENTA y EMPEZAR GRATIS abren `/acceso` con la pestaña CREAR CUENTA y el campo Correo electrónico visible.
- [x] `/acceso` y `/acceso?modo=xyz` abren INICIAR SESIÓN.
- [x] En `/acceso?modo=registro`, pulsar Iniciar Sesión en la nav cambia a la pestaña INICIAR SESIÓN.

**Acerca de**

- [x] `/acerca` muestra la misión, tres destacados, el divisor y el contacto.
- [x] Enviar con un campo vacío, o solo con espacios, sacude la tarjeta y muestra COMPLETA TODOS LOS CAMPOS.
- [x] Tras ese error, el foco queda en el primer campo vacío y el texto se anuncia con `role="alert"`.
- [x] Enviar con los tres campos llenos muestra la terminal con GRACIAS y el nombre en mayúsculas.
- [x] Enviar no hace ninguna petición de red ni escribe en `localStorage`.
- [x] ENVIAR OTRO MENSAJE muestra el formulario vacío.
- [x] Salir de `/acerca` y volver muestra el formulario vacío, sin error ni terminal.

**Movimiento**

- [x] Sin JavaScript, todas las secciones de `/` y `/acerca` son visibles.
- [x] Con `prefers-reduced-motion: reduce`, todas las secciones de `/` y `/acerca` son visibles y no se animan.
- [x] Sin esa preferencia, las secciones aparecen al hacer scroll.

## Decisiones

- **Sí:** Inicio en `/` y Biblioteca en `/biblioteca`. Refleja el menú del prototipo nuevo.
- **No:** Inicio en `/inicio`. La landing no sería lo primero que se ve.
- **Sí:** `/acerca`. **No:** `/acerca-de`. Se prefieren rutas cortas, como `/salon`.
- **Sí:** todos los regresos van a la Biblioteca. El usuario conserva el recorrido que ya conoce.
- **Sí:** este spec reemplaza los criterios del SPEC 01 que ponían la Biblioteca en `/`. El SPEC 01 no se edita, porque ya está implementado.
- **Sí:** contacto simulado. **No:** envío real, porque necesita servicio de correo y control de spam.
- **Sí:** corregir `12+` con `GAMES.length`. Contradice el catálogo a la vista.
- **Sí:** el resto de los datos inventados queda literal. Son datos de prueba, como las tablas del SPEC 01.
- **Sí:** `?modo=registro` para abrir la pestaña correcta. El prototipo abría INICIAR SESIÓN desde un botón que dice CREAR CUENTA.
- **Sí:** error con texto y foco. **No:** solo la sacudida, porque no dice qué falta ni sirve con lector de pantalla.
- **Sí:** el correo solo debe tener algo escrito. Nadie lo usa todavía.
- **No:** validación del navegador. Su mensaje no sigue el tema ni garantiza español.
- **No:** copiar el CSS del GAMEPAD. Ninguna de las dos páginas lo usa.
- **Sí:** contenido visible sin JavaScript y con movimiento reducido. El prototipo dejaba las secciones invisibles sin JavaScript.
- **Sí:** Inicio y Acerca de son Server Components. Solo `Reveal` y `ContactForm` necesitan el cliente.

## Riesgos

| Riesgo                                                                         | Mitigación                                                                 |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| El keyframe `bounce` choca con el de Tailwind.                                 | Se renombra a `arrowBounce`, como ya se hizo con `neonPulse`.              |
| Cuatro enlaces no caben en la nav apenas arriba de 840 px.                     | Revisar a 841 px. Si se desborda, reducir espacios en ese rango.           |
| `searchParams` fuera de `<Suspense>` da error con `cacheComponents`.           | Leerlo dentro de `<Suspense>`, igual que los `params`.                     |
| Next.js oculta las rutas sin desmontarlas, y el formulario conserva su estado. | Reiniciar en la limpieza de `useLayoutEffect`, como `AuthForm`.            |
| Las portadas CSS se diseñaron para tarjetas más grandes.                       | Comparar la sección 02 con `arcade-vault-standalone.html` abierto al lado. |
| El sello FREE PLAY sale de su tarjeta y puede causar scroll horizontal.        | Revisar a 375 px y ajustar su posición si hace falta.                      |

## Lo que **no** está en este spec

- Envío o guardado real del contacto.
- Actividad y estadísticas con datos reales.
- GAMEPAD con temas.
- Movimiento reducido en las pantallas del SPEC 01.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
