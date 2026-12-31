# SPEC 05 — Conexión con Supabase

> **Estado:** Borrador
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-31
> **Objetivo:** Conectar la app con un proyecto de Supabase en la nube y comprobarlo con la ruta `/api/salud`, sin cambiar ninguna pantalla.

## Por qué existe este spec

El login real y las puntuaciones reales necesitan una base de datos. Este spec deja lista solo la base técnica: paquetes, llaves, clientes, migraciones y una prueba. Así, los specs siguientes ya no discuten la conexión.

La rama local `agregando-supabase` fue un intento anterior. No se usa ni se une: todo se hace desde cero.

## Alcance

**Dentro:**

- Paquetes `@supabase/supabase-js` y `@supabase/ssr`, y el CLI `supabase` como dependencia de desarrollo.
- Dos variables nuevas en `.env.local` y en `.env.example`.
- Cliente de servidor y cliente de navegador, ambos con la llave publicable.
- Carpeta `supabase/` con la configuración del CLI y la primera migración.
- Tabla `app_status`, con una fila y solo lectura pública.
- Tipos de TypeScript generados desde la base.
- Ruta `GET /api/salud`, que lee esa fila.
- MCP de Supabase para Claude Code, limitado a un proyecto y de solo lectura.
- Skills oficiales `supabase` y `supabase-postgres-best-practices`.

**Fuera de alcance (para futuros specs):**

- Login, registro y perfiles. `/acceso` sigue simulado.
- `proxy.ts` y la renovación de sesión.
- Guardar o mostrar puntuaciones reales.
- Pasar el catálogo de juegos a la base.
- Guardar los mensajes de contacto.
- Llave secreta y tareas de administración.
- Supabase local con Docker.
- Storage, Realtime y Edge Functions.
- Migraciones automáticas en CI y proyecto separado de producción.

## Modelo de datos

Una sola tabla. El archivo lo crea `supabase migration new`, que le pone la fecha al nombre:

```sql
-- supabase/migrations/<timestamp>_create_app_status.sql
create table public.app_status (
  id smallint primary key default 1 check (id = 1),
  label text not null,
  created_at timestamptz not null default now()
);

alter table public.app_status enable row level security;

revoke all on table public.app_status from anon, authenticated;
grant select on table public.app_status to anon, authenticated;

create policy "app_status is readable by everyone"
  on public.app_status for select
  to anon, authenticated
  using (true);

insert into public.app_status (label) values ('arcade-vault');
```

Variables de entorno:

| Variable                               | Contenido                                                | Visible en el navegador |
| -------------------------------------- | -------------------------------------------------------- | ----------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto, `https://<ref>.supabase.co`            | Sí, a propósito         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Llave publicable. Empieza con `sb_publishable_`          | Sí, a propósito         |

Archivos nuevos:

| Archivo                          | Contenido                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `lib/supabase/config.ts`         | `getSupabaseConfig()`: devuelve `{ url, publishableKey }`, o lanza un error que nombra lo que falta. |
| `lib/supabase/server.ts`         | `createClient()` asíncrono, con `createServerClient` y `cookies()`.                                  |
| `lib/supabase/client.ts`         | `createClient()` con `createBrowserClient`.                                                          |
| `lib/supabase/database.types.ts` | Tipo `Database`, generado por el CLI. No se edita a mano.                                            |
| `app/api/salud/route.ts`         | `GET` de la prueba de conexión.                                                                      |
| `supabase/`                      | `config.jsonc`, el `.gitignore` del CLI y `migrations/`.                                             |
| `.mcp.json`                      | Servidor MCP de Supabase.                                                                            |
| `.claude/skills/`                | Las dos skills, con su `skills-lock.json` en la raíz.                                                |

Respuestas de `/api/salud`, siempre con `Cache-Control: no-store`:

| Caso                                                         | Código | Cuerpo          |
| ------------------------------------------------------------ | ------ | --------------- |
| La fila se leyó                                              | 200    | `{"ok":true}`   |
| Falta una variable, hay error, no hay fila o pasan 5 segundos | 503    | `{"ok":false}` |

Convenciones:

- El motivo de un 503 va solo al log del servidor, con el prefijo `[supabase]`.
- Se crea un cliente de servidor nuevo en cada petición. Nunca se guarda a nivel de módulo.
- `getSupabaseConfig()` escribe completo `process.env.NEXT_PUBLIC_...`. Next.js no reemplaza nombres calculados en el navegador.
- En la base, los nombres van en `snake_case`. En TypeScript siguen en camelCase y PascalCase.
- Toda tabla nueva lleva RLS y `grant` explícito en su misma migración.
- La base cambia solo con migraciones, nunca desde el panel ni por MCP.

## Plan de implementación

Antes de escribir código, leer `route.md` y `connection.md` en `node_modules/next/dist/docs/app/api-reference/`, y la guía de Supabase para Next.js con `@supabase/ssr`.

1. **Skills y MCP.** Instalar las dos skills con `npx skills add supabase/agent-skills --agent claude-code --copy`, solo en el proyecto. Crear `.mcp.json` con el servidor `https://mcp.supabase.com/mcp` y los parámetros `project_ref=<ref>`, `read_only=true` y `features=docs,database,debugging`. El usuario da el `ref`, aprueba el servidor y entra a su cuenta con `/mcp`. Prueba: `/mcp` muestra `supabase` conectado.
2. **Dependencias y variables.** Instalar los dos paquetes y el CLI (`--save-dev`). Agregar las dos variables a `.env.example`, sin valores, y corregir su nota "Server only", que ya no vale para todas. Prueba: `npm run build` pasa.
3. **Llaves locales (lo hace el usuario).** Copiar del panel de Supabase la URL y la llave publicable a `.env.local`. No usar la llave `anon` antigua ni una `sb_secret_`. Prueba: `git status` no muestra `.env.local`.
4. **CLI enlazado.** Correr `npx supabase init`. El usuario corre `npx supabase login` y `npx supabase link --project-ref <ref>`, porque piden datos de su cuenta. Prueba: `npx supabase migration list --remote` responde sin error.
5. **Primera migración.** Crearla con `npx supabase migration new create_app_status` y pegar el SQL de este spec. Revisar con `npx supabase db push --remote --dry-run`. Con el visto bueno del usuario, aplicar con `npx supabase db push --remote`. Prueba: la tabla aparece en el panel con una fila.
6. **Tipos.** Generar `lib/supabase/database.types.ts` con `npx supabase gen types typescript --remote --schema public`. Prueba: el archivo contiene `app_status` y el chequeo de tipos pasa.
7. **Clientes.** Crear `config.ts`, `server.ts` y `client.ts` en `lib/supabase/`, los dos clientes con el tipo `Database`. Prueba: el chequeo de tipos y `npm run build` pasan.
8. **Ruta de salud.** Crear `app/api/salud/route.ts`. Llamar a `await connection()` al inicio y fuera del `try`, para que el build no guarde una respuesta fija. Leer la fila con un límite de 5 segundos. Prueba: `/api/salud` responde 200.
9. **Documentación.** Agregar a `CLAUDE.md` los clientes, las variables, la ruta, los comandos de migración y tipos, y la regla de cambiar la base solo con migraciones. Prueba: `CLAUDE.md` dice también que login y puntuaciones siguen simulados.

## Criterios de aceptación

**General**

- [ ] `npm run build` termina sin errores, también sin las dos variables nuevas definidas.
- [ ] `npx eslint app components lib` termina sin errores.
- [ ] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [ ] `git diff main -- components` no muestra cambios.
- [ ] `/acceso` y guardar una puntuación funcionan igual que antes, con `av_user` y `av_scores`.

**Conexión**

- [ ] `GET /api/salud` responde 200 y `{"ok":true}` en `npm run dev`.
- [ ] Responde lo mismo con `npm run build` y `npm run start`.
- [ ] Sin una de las variables al compilar y arrancar, responde 503, y el log nombra la que falta.
- [ ] Con una llave publicable inválida, responde 503 y `{"ok":false}`, sin el motivo en el cuerpo.
- [ ] Con una URL que no contesta, responde 503 en menos de 7 segundos.
- [ ] La respuesta trae `Cache-Control: no-store`.

**Base de datos**

- [ ] `npx supabase migration list --remote` muestra la migración en local y en remoto.
- [ ] La tabla `app_status` tiene RLS activo y exactamente una fila.
- [ ] Con la llave publicable, insertar, cambiar o borrar en `app_status` devuelve el error `42501`.
- [ ] Volver a generar los tipos no cambia `lib/supabase/database.types.ts`.

**Seguridad y herramientas**

- [ ] `.env.local` no aparece en `git status`, y `.env.example` no tiene valores reales.
- [ ] Buscar `sb_secret_` y `service_role` en `app`, `components`, `lib`, `.env.local` y `.mcp.json` no da resultados.
- [ ] `.mcp.json` tiene `project_ref` y `read_only=true`, y no tiene ningún token.
- [ ] Por MCP, leer `app_status` funciona y crear una tabla falla.
- [ ] Las dos skills aparecen en una sesión nueva de Claude Code.

## Decisiones

- **Sí:** solo la conexión. **No:** login y puntuaciones aquí, porque tocan muchas pantallas y cada uno pide su spec.
- **Sí:** empezar desde cero. **No:** la rama `agregando-supabase`, porque el usuario no quedó conforme con ella. No se borra.
- **Sí:** proyecto en la nube, que ya existe. **No:** Supabase local, porque exige Docker.
- **Sí:** migraciones SQL en el repositorio. **No:** cambios en el panel, porque no dejan historial y hacen fallar `db push`.
- **Sí:** llave publicable. **No:** llave `anon`, porque Supabase la retira a inicios de 2027.
- **No:** llave secreta. Se salta RLS y nada de este spec la necesita.
- **Sí:** clientes de servidor y navegador. **No:** `proxy.ts`, porque solo renueva sesiones y aún no hay login.
- **Sí:** tabla `app_status`. **No:** tabla de juegos, porque habría dos copias del catálogo.
- **Sí:** ruta `/api/salud`. **No:** script, porque no prueba el cliente dentro de Next.js. **No:** página temporal, porque habría que borrarla.
- **Sí:** respuesta 503 sin detalles. La ruta es pública y el motivo solo le sirve al equipo.
- **Sí:** `revoke` antes del `grant`. El permiso inicial de una tabla nueva depende de la configuración del proyecto.
- **Sí:** tipos generados y guardados en git. El build no necesita entonces acceso a Supabase.
- **Sí:** `snake_case` en SQL. Postgres pasa a minúsculas los nombres sin comillas.
- **Sí:** MCP de solo lectura. **No:** con escritura, porque la base podría quedar distinta a las migraciones.
- **Sí:** `project_ref` a la vista en `.mcp.json`. No es secreto: ya es parte de la URL pública.
- **Sí:** skills con `--copy` y solo para Claude Code. Evita la copia doble en `.agents/` y los enlaces simbólicos en Windows.

## Riesgos

| Riesgo                                                                                   | Mitigación                                                                                      |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Desde la versión 3, el CLI trabaja en local si no se le dice otra cosa.                  | Usar `--remote` en `db push`, `migration list` y `gen types`.                                   |
| `db push` cambia una base real.                                                          | Correr antes `--dry-run` y pedir el visto bueno del usuario.                                    |
| El build guarda la respuesta de `/api/salud` como estática.                              | `await connection()` fuera del `try`, y probar con `npm run start`.                             |
| Alguien llama muchas veces a `/api/salud`.                                               | Se acepta: lee una sola fila. El límite por IP va en otro spec.                                 |
| Un proyecto gratuito puede pausarse por falta de uso.                                    | `/api/salud` responde 503. Se reactiva desde el panel.                                          |
| Texto guardado en la base intenta dar órdenes a Claude por MCP.                          | Solo lectura, un solo proyecto y aprobación manual de cada llamada.                             |
| Una tabla futura sin RLS queda abierta, porque la llave publicable es visible.           | Regla en `CLAUDE.md`: RLS y `grant` en la misma migración.                                      |
| `>` en PowerShell puede agregar un BOM al archivo de tipos.                              | Generar el archivo desde Git Bash.                                                              |

## Lo que **no** está en este spec

- Login, registro, perfiles y `proxy.ts`.
- Puntuaciones reales y catálogo en la base.
- Mensajes de contacto guardados.
- Llave secreta.
- Supabase local, CI y proyecto de producción.
- Storage, Realtime y Edge Functions.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
