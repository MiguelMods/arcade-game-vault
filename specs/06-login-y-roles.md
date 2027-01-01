# SPEC 06 — Login real y roles

> **Estado:** Borrador
> **Depende de:** SPEC 01, SPEC 04, SPEC 05
> **Fecha:** 2027-01-01
> **Objetivo:** Reemplazar el login simulado por cuentas reales de Supabase con rol de jugador o administrador, donde solo quien tiene cuenta guarda sus puntuaciones.

## Por qué existe este spec

Hoy `/acceso` acepta cualquier nombre y las puntuaciones viven en `localStorage`. Este spec crea las cuentas, los roles y la primera tabla de puntuaciones. Los permisos viven en la base, con RLS, y no en la interfaz.

Este spec gana sobre el SPEC 01 en el acceso y en guardar puntuaciones, y sobre el SPEC 04 en el modal de fin.

## Alcance

**Dentro:**

- Registro con nombre de jugador, correo y contraseña.
- Confirmación del correo, enviada con Resend por SMTP desde el dominio del usuario.
- Inicio de sesión con correo y contraseña, y cierre de sesión.
- Roles `player` y `admin`. Toda cuenta nueva es `player`.
- Insignia ADMIN en la barra para los administradores.
- Tarjeta de cuenta en `/acceso` cuando ya hay sesión.
- Guardar puntuaciones de ROCAS en la base, solo con sesión.
- Mejor marca real del jugador en `/salon`.
- Juego libre para invitados, en los ocho juegos, sin guardar.
- Quitar los botones GOOGLE y GITHUB.

**Fuera de alcance (para futuros specs):**

- Activar y desactivar juegos, y cualquier página de administración.
- Cambiar roles desde la app.
- Recuperar o cambiar la contraseña, y cambiar correo o nombre.
- Borrar la cuenta desde la app.
- Login con Google o GitHub.
- Tablas globales reales en `/salon`, `/juego/[id]` y la portada.
- Guardar puntuaciones de los siete juegos simulados.
- Guardar la partida de un invitado cuando después inicia sesión.
- Protección contra puntuaciones inventadas.
- CAPTCHA.

## Modelo de datos

Dos migraciones. Los archivos los crea `supabase migration new`.

```sql
-- supabase/migrations/<timestamp>_create_profiles.sql
create type public.user_role as enum ('player', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  player_name text not null unique check (player_name ~ '^[A-Z0-9_]{3,10}$'),
  role public.user_role not null default 'player',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create schema if not exists private;

-- The role is never read from the metadata: the user controls it
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, player_name)
  values (new.id, new.raw_user_meta_data ->> 'player_name');
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Only answers yes or no
create function public.is_player_name_available(candidate text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.profiles where player_name = candidate);
$$;
revoke execute on function public.is_player_name_available(text) from public;
grant execute on function public.is_player_name_available(text) to anon, authenticated;
```

```sql
-- supabase/migrations/<timestamp>_create_scores.sql
create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  game_id text not null check (game_id = 'rocas'),
  score integer not null check (score between 0 and 9999999),
  created_at timestamptz not null default now()
);

create index scores_user_game_score_idx on public.scores (user_id, game_id, score desc);

alter table public.scores enable row level security;
revoke all on table public.scores from anon, authenticated;
grant select, insert (game_id, score) on table public.scores to authenticated;

create policy "Users can read their own scores"
  on public.scores for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own scores"
  on public.scores for insert to authenticated
  with check ((select auth.uid()) = user_id);
```

Permisos resultantes:

| Acción                         | Invitado | Jugador | Administrador |
| ------------------------------ | -------- | ------- | ------------- |
| Ver las páginas y jugar        | Sí       | Sí      | Sí            |
| Guardar puntuaciones de ROCAS  | No       | Sí      | Sí            |
| Leer perfil y puntuaciones     | No       | Propios | Propios       |
| Cambiar un rol desde la app    | No       | No      | No            |
| Insignia ADMIN                 | No       | No      | Sí            |

Tipos en la app:

```ts
// lib/session.ts
export type UserRole = Database["public"]["Enums"]["user_role"];
export type SessionUser = { id: string; name: string; role: UserRole };
export type Session =
  | { status: "loading"; user: null }
  | { status: "guest"; user: null }
  | { status: "signedIn"; user: SessionUser };
```

Archivos:

| Archivo                               | Cambio                                                                                         |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `lib/auth.ts`                         | Nuevo. Validación de nombre, correo y contraseña, y textos de error en español.                |
| `lib/session.ts`                      | Se reescribe sobre Supabase: `useSession()`, `signUp`, `signIn`, `signOut`, `resendConfirmation`. |
| `lib/playerScores.ts`                 | Nuevo. `savePlayerScore(gameId, score)` y `getBestScore(gameId)`.                              |
| `app/acceso/confirmar/route.ts`       | Nuevo. `GET` que recibe el enlace del correo.                                                  |
| `app/acceso/page.tsx`                 | Lee también `?aviso=enlace`.                                                                   |
| `components/AuthForm.tsx`             | Formularios reales, mensajes y tarjeta de cuenta.                                              |
| `components/Nav.tsx`                  | Insignia ADMIN y estado de carga.                                                              |
| `components/GamePlayer.tsx`           | Modal de fin según sesión y juego.                                                             |
| `components/HallOfFame.tsx`           | Mejor marca real.                                                                              |
| `supabase/templates/confirmation.html` | Nuevo. Copia versionada del correo de confirmación.                                            |
| `lib/supabase/database.types.ts`      | Se genera otra vez.                                                                            |
| `lib/supabase/server.ts`              | Se corrige el comentario que anuncia `proxy.ts`.                                               |
| `app/globals.css`, `CLAUDE.md`        | Estilos necesarios y documentación.                                                            |

Convenciones:

- Nombre: de 3 a 10 caracteres, `A-Z`, `0-9` y `_`. El formulario lo pasa a mayúsculas. Es único y no cambia.
- Contraseña: de 8 a 72 bytes.
- Registro, acceso y puntuaciones usan el cliente de navegador de `lib/supabase/client.ts`. Solo la ruta de confirmación usa el de servidor.
- Si la sesión existe pero el perfil no se puede leer, el nombre sale de los metadatos y el rol es `player`.
- Si faltan las variables de Supabase, `useSession()` devuelve `guest` y los formularios muestran el error general.
- Las claves `av_user` y `av_scores` dejan de usarse. No se migran ni se borran del navegador.

## Pantallas y estados

**`/acceso` sin sesión**

| Caso                                   | Resultado                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------- |
| Dato inválido                          | Mensaje junto al campo. No se envía nada.                                                   |
| Enviando                               | Botón deshabilitado.                                                                        |
| Registro aceptado                      | "Revisa tu correo", con el botón REENVIAR CORREO. No hay sesión todavía.                    |
| Nombre ocupado                         | "Ese nombre ya está en uso."                                                                |
| Correo que ya tiene cuenta confirmada  | El mismo "Revisa tu correo", para no revelar que existe. El texto sugiere iniciar sesión.   |
| Acceso correcto                        | Va a `/biblioteca` con sesión.                                                              |
| Correo o contraseña incorrectos        | "Correo o contraseña incorrectos." No dice cuál falló.                                      |
| Cuenta sin confirmar                   | "Falta confirmar tu correo.", con REENVIAR CORREO.                                          |
| Demasiados intentos                    | "Demasiados intentos. Espera un momento."                                                   |
| Cualquier otro error                   | "No se pudo completar. Intenta de nuevo." Se conserva lo escrito.                           |
| JUGAR COMO INVITADO                    | Va a `/biblioteca` sin sesión.                                                              |

REENVIAR CORREO queda deshabilitado 60 segundos después de cada envío.

**`/acceso` con sesión:** tarjeta con el nombre, el rol en español (JUGADOR o ADMINISTRADOR), IR A LA BIBLIOTECA y CERRAR SESIÓN.

**`/acceso/confirmar`**

| Caso                          | Resultado                                                                                                        |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Enlace válido                 | Confirma, abre la sesión y redirige a `/biblioteca`.                                                             |
| Enlace vencido, usado o roto  | Redirige a `/acceso?aviso=enlace`: "El enlace no es válido o ya se usó. Si ya confirmaste, inicia sesión."       |

**FIN DEL JUEGO**

| Caso                     | Resultado                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| ROCAS, con sesión        | Nombre de la cuenta, sin poder editarlo, y GUARDAR PUNTUACIÓN.                                         |
| ROCAS, guardando         | Botón deshabilitado. Al terminar: PUNTUACIÓN GUARDADA.                                                 |
| ROCAS, error al guardar  | "No se pudo guardar. Intenta de nuevo." El botón sigue activo.                                         |
| ROCAS, invitado          | "Inicia sesión para guardar tus próximas puntuaciones.", con enlace a `/acceso`. Esa partida se pierde. |
| Los otros siete juegos   | "Juego de demostración: todavía no guarda puntuaciones."                                               |

**`/salon`:** la tabla global sigue simulada. Debajo:

| Caso                                    | Resultado                                                               |
| --------------------------------------- | ----------------------------------------------------------------------- |
| Invitado o sesión cargando              | No hay fila propia, como hoy.                                           |
| Con marca en el juego elegido           | Nombre, puntuación y fecha reales. El rango muestra `—`.                |
| Sin marca, o juego simulado             | "AÚN NO TIENES MARCA EN" y el nombre del juego.                         |
| Error al leer                           | "No se pudo cargar tu marca."                                           |

**Barra:** mientras la sesión carga, el botón de acceso reserva su espacio sin mostrar texto.

## Plan de implementación

Antes de escribir código, leer `guides/preserving-ui-state.md` y `api-reference/file-conventions/route.md` en `node_modules/next/dist/docs/app/`, y las guías de Supabase sobre Next.js y plantillas de correo. Invocar `frontend-design` antes de los pasos 6 a 9.

1. **Correo (lo hace el usuario, con guía).** Crear `supabase/templates/confirmation.html`, en español, con el enlace `{{ .SiteURL }}/acceso/confirmar?token_hash={{ .TokenHash }}&type=email`. El usuario verifica su dominio en Resend y crea una llave solo para SMTP. En el panel de Supabase configura:
   - SMTP: `smtp.resend.com`, puerto `465`, usuario `resend`, y un remitente de su dominio.
   - Confirmación de correo activada y contraseña mínima de 8.
   - Site URL: `http://localhost:3000`, hasta que la app se publique.
   - La plantilla de confirmación, pegada desde el archivo.

   Prueba: el panel conserva los cuatro ajustes y Resend muestra el dominio verificado.
2. **Perfiles.** Crear la primera migración con el SQL de este spec. Revisar con `--dry-run`, pedir el visto bueno del usuario y aplicar con `npx supabase db push --remote`. Prueba: `profiles` aparece con RLS activo, y la app sigue igual.
3. **Puntuaciones.** Lo mismo con la segunda migración. Después, generar los tipos. Prueba: el chequeo de tipos pasa y `database.types.ts` contiene `profiles` y `scores`.
4. **Validación.** Crear `lib/auth.ts`. Prueba: el chequeo de tipos pasa.
5. **Confirmación.** Crear `app/acceso/confirmar/route.ts` con `verifyOtp`. Solo acepta `type=email`, y sus destinos son fijos. Prueba: abrirla sin parámetros redirige a `/acceso?aviso=enlace`.
6. **Sesión y formularios.** Reescribir `lib/session.ts` y adaptar sus usos en `AuthForm.tsx`, `Nav.tsx`, `GamePlayer.tsx` y `HallOfFame.tsx`. Conectar registro, acceso y reenvío, y quitar los botones sociales. `saveScore()` se conserva hasta el paso 8. Prueba: registrarse, confirmar, salir y volver a entrar.
7. **Cuenta e insignia.** Agregar la tarjeta de `/acceso`, la insignia ADMIN y el estado de carga de la barra. Prueba: cerrar sesión funciona a 375 px.
8. **Guardar.** Crear `lib/playerScores.ts` y cambiar el modal de `GamePlayer.tsx`. Borrar `saveScore()` y todo uso de `localStorage` en `lib/session.ts`. Prueba: una partida guardada aparece en la tabla `scores`.
9. **Mejor marca.** Leerla en `HallOfFame.tsx` al entrar y al cambiar de juego. Ignorar respuestas de un juego que ya no está elegido. Prueba: `/salon` muestra la marca recién guardada.
10. **Primer administrador y documentación.** Actualizar `CLAUDE.md` y el comentario de `server.ts`. Documentar en `CLAUDE.md` esta única excepción a la regla de migraciones, que el usuario corre en el SQL Editor:

    ```sql
    update public.profiles set role = 'admin' where player_name = '<NOMBRE>';
    ```

    Prueba: al recargar, esa cuenta ve la insignia ADMIN.

## Criterios de aceptación

**General**

- [ ] `npm run build` termina sin errores, también sin las variables de Supabase.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [ ] `/`, `/biblioteca`, `/juego/rocas`, `/juego/rocas/jugar`, `/salon`, `/acerca` y `/acceso` abren con y sin sesión, sin errores en la consola.
- [ ] `/acceso` y el modal de fin no tienen scroll horizontal a 375 px.
- [ ] La barra no se desborda a 375 px ni a 841 px: como invitado, y con un nombre de 10 caracteres e insignia ADMIN.
- [ ] Buscar `av_user`, `av_scores` y `localStorage` en `app`, `components` y `lib` no da resultados.

**Registro**

- [ ] Un registro válido muestra "Revisa tu correo" y no abre sesión.
- [ ] El correo llega a una dirección que no es la del dueño de Resend ni de su equipo.
- [ ] El enlace abre `/biblioteca` con sesión, también en otro navegador.
- [ ] Abrir el mismo enlace por segunda vez lleva a `/acceso` con el aviso de enlace.
- [ ] La cuenta nueva tiene rol `player`, aunque el registro envíe `role: "admin"` en los metadatos.
- [ ] Un nombre ya usado muestra "Ese nombre ya está en uso.", también escrito en minúsculas.
- [ ] Un nombre de 2 caracteres, un correo inválido o una contraseña de 7 caracteres no envían nada.
- [ ] Registrar un correo ya confirmado muestra lo mismo que uno nuevo.
- [ ] REENVIAR CORREO manda otro correo y queda deshabilitado 60 segundos.

**Sesión**

- [ ] Con datos correctos se entra a `/biblioteca`, y la barra muestra el nombre.
- [ ] Un correo inexistente y una contraseña incorrecta muestran el mismo mensaje.
- [ ] Una cuenta sin confirmar no entra y ve REENVIAR CORREO.
- [ ] La sesión sigue abierta al recargar y al cerrar y abrir el navegador.
- [ ] Cerrar sesión en una pestaña la cierra en las otras pestañas del mismo navegador.
- [ ] `/acceso` con sesión muestra la tarjeta de cuenta, no el formulario.
- [ ] `/acceso` no muestra GOOGLE ni GITHUB.

**Roles y permisos**

- [ ] Una cuenta `admin` ve la insignia ADMIN; una `player`, no.
- [ ] Con la sesión de un jugador, cambiar `role` en `profiles` por la API devuelve `42501`.
- [ ] Con la sesión de un jugador, leer `profiles` y `scores` solo devuelve sus propias filas.
- [ ] Sin sesión, leer `profiles` e insertar en `scores` devuelve `42501`.
- [ ] Insertar en `scores` enviando `user_id` devuelve `42501`.
- [ ] Con sesión, cambiar o borrar una fila de `scores` devuelve `42501`.
- [ ] Insertar una puntuación negativa o de otro juego falla con `23514`.

**Puntuaciones**

- [ ] Un jugador guarda una partida de ROCAS, y la fila tiene su `user_id` y la puntuación del HUD.
- [ ] Un doble clic en GUARDAR PUNTUACIÓN crea una sola fila.
- [ ] Sin conexión, guardar muestra el error; al volver la conexión, reintentar funciona.
- [ ] Un invitado juega ROCAS completo y ve el enlace a `/acceso` en lugar de GUARDAR PUNTUACIÓN.
- [ ] Los otros siete juegos muestran el aviso de demostración, con y sin sesión.
- [ ] `/salon` muestra en ROCAS la puntuación más alta del jugador, no la última.
- [ ] `/salon` muestra "AÚN NO TIENES MARCA EN" en un juego sin marca.

**Seguridad**

- [ ] Buscar `sb_secret_` y `service_role` en `app`, `components`, `lib` y `.env.local` no da resultados.
- [ ] Ni la llave SMTP ni el correo del administrador aparecen en git.
- [ ] El revisor de seguridad de Supabase no muestra avisos nuevos, salvo el de `is_player_name_available`.

## Decisiones

- **Sí:** cuentas y guardar puntuaciones en un solo spec. Guardar es lo que distingue a un jugador de un invitado.
- **Sí:** entrar con correo. **No:** entrar con usuario, porque exige la llave secreta para buscar el correo.
- **Sí:** confirmar el correo. **No:** acceso inmediato, porque alguien podría registrar un correo ajeno.
- **Sí:** SMTP de Resend. **No:** el correo incluido de Supabase, porque solo llega al equipo y manda 2 por hora.
- **Sí:** `token_hash` en el enlace. El enlace normal solo funciona en el navegador donde se hizo el registro.
- **Sí:** rol en `profiles`. **No:** en `user_metadata`, porque el usuario puede editarlo. **No:** en el JWT, porque tarda en actualizarse y nada lo necesita aún.
- **Sí:** valores `player` y `admin` en inglés, como el resto del código. La interfaz los muestra en español.
- **Sí:** enum para el rol. Solo hay dos valores, y los tipos generados los conocen.
- **Sí:** nombre único y fijo. Las tablas globales futuras no tendrán dos jugadores iguales.
- **Sí:** perfil creado por un trigger. **No:** desde el navegador, porque una cuenta podría quedar sin perfil.
- **Sí:** `is_player_name_available` con `security definer` en `public`. Un invitado no puede leer `profiles`, y la función solo responde sí o no.
- **Sí:** cliente de navegador para la sesión. Las pantallas que la usan ya son Client Components.
- **No:** `proxy.ts` todavía. Ninguna pantalla del servidor lee la sesión, y el cliente de navegador la renueva. Llega con las páginas de administración.
- **Sí:** primer administrador con SQL manual. Cambia un dato, no la estructura, y su nombre no queda en git.
- **Sí:** solo la insignia ADMIN. **No:** una página `/admin` vacía.
- **Sí:** tarjeta de cuenta en `/acceso`. El enlace "Cuenta" del menú móvil ya lleva ahí, y hoy muestra el formulario.
- **Sí:** cerrar sesión solo en el navegador actual. **No:** en todos los dispositivos.
- **Sí:** guardar solo ROCAS. **No:** los ocho, porque los otros siete inventan sus puntos.
- **Sí:** guardar con botón. **No:** automático. El jugador decide, como hoy.
- **Sí:** perder la partida del invitado. **No:** esperar al login, porque la confirmación por correo complica ese caso.
- **No:** migrar `av_scores`. Son puntuaciones locales, sin dueño y en su mayoría simuladas.
- **Sí:** quitar los botones sociales. Un botón que no hace nada confunde en un login real.

## Riesgos

| Riesgo                                                                              | Mitigación                                                                                      |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Un jugador envía una puntuación inventada por la API.                               | Se acepta: solo la ve esa persona. Resolverlo antes de hacer tablas globales reales.            |
| Quien olvida su contraseña pierde el acceso.                                        | Se acepta hasta el spec de recuperación, que conviene hacer pronto.                             |
| Si falla el trigger, nadie puede registrarse.                                       | Validar antes de enviar y probar un registro real justo después de la migración.                |
| Dos personas piden el mismo nombre a la vez.                                        | La restricción `unique` rechaza una. Tras un error, volver a consultar el nombre.               |
| Una cuenta sin confirmar ocupa un nombre.                                           | Se acepta. Se borra a mano desde el panel si hace falta.                                        |
| Un antivirus de correo abre el enlace antes que la persona.                         | La cuenta queda confirmada igual. El aviso invita a iniciar sesión.                             |
| El correo cae en spam o supera el límite de envío.                                  | Dominio verificado, botón de reenvío y límite ajustable en el panel.                            |
| Site URL apunta a `localhost` al publicar la app.                                   | Cambiarla en el panel antes de publicar. Se anota en `CLAUDE.md`.                               |
| Una cuenta creada desde el panel falla, porque no lleva `player_name`.              | Crear las cuentas siempre desde `/acceso`. Se anota en `CLAUDE.md`.                             |
| La red falla después de guardar, y el reintento crea una fila repetida.             | Se acepta: la mejor marca no cambia.                                                            |
| Next.js oculta rutas sin desmontarlas, y quedan contraseñas escritas.               | Conservar la limpieza con `useLayoutEffect` de `AuthForm.tsx`.                                  |

## Lo que **no** está en este spec

- Activar y desactivar juegos, y páginas de administración.
- Cambiar roles desde la app.
- Recuperar contraseña, editar perfil y borrar cuenta.
- Login con Google o GitHub.
- Tablas globales reales.
- Puntuaciones de juegos simulados o de invitados.
- Protección contra trampas y CAPTCHA.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
