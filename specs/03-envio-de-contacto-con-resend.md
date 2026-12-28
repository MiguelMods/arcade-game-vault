# SPEC 03 — Envío de contacto con Resend

> **Estado:** Implementado
> **Depende de:** SPEC 02
> **Fecha:** 2026-12-27
> **Objetivo:** Enviar por correo al equipo, con Resend, cada mensaje del formulario de contacto de `/acerca`.

## Alcance

**Dentro:**

- Un correo de aviso al equipo por cada mensaje válido, con el correo del visitante en `replyTo`.
- Server Action que valida los datos y llama a Resend con el paquete npm `resend`.
- Configuración con `RESEND_API_KEY` y `CONTACT_TO_EMAIL` en `.env.local`, y un `.env.example` sin valores reales.
- Validación del formato del correo, en cliente y servidor.
- Largo máximo por campo y campo trampa (honeypot) contra bots.
- Estados nuevos del formulario: enviando, correo inválido y envío fallido.

**Fuera de alcance (para futuros specs):**

- Dominio propio, DNS y remitente de producción.
- Correo de confirmación al visitante.
- Límite por IP y CAPTCHA.
- Guardar los mensajes en una base de datos.
- Plugin, MCP, CLI y skills de Resend.
- Webhooks y seguimiento de entrega o rebote.
- Envío del formulario sin JavaScript.

## Modelo de datos

No se guarda nada. Solo aparecen tipos y constantes compartidos entre cliente y servidor:

```ts
// lib/contact.ts
export type ContactFields = { name: string; email: string; message: string };

export type ContactField = keyof ContactFields;

export const CONTACT_LIMITS: Record<ContactField, number> = {
  name: 80,
  email: 254,
  message: 2000,
};

export type ContactError =
  | { kind: "empty"; field: ContactField }
  | { kind: "invalidEmail"; field: "email" }
  | { kind: "tooLong"; field: ContactField }
  | { kind: "sendFailed" };

export type ContactResult = { ok: true } | { ok: false; error: ContactError };
```

Variables de entorno, solo de servidor:

| Variable           | Contenido                                                         |
| ------------------ | ----------------------------------------------------------------- |
| `RESEND_API_KEY`   | Llave de Resend. Hoy está en Windows como `resend-api-key-value`. |
| `CONTACT_TO_EMAIL` | Correo que recibe los mensajes.                                   |

Convenciones:

- `lib/contact.ts` exporta también `validateContact(fields)`, que devuelve el primer `ContactError` o `null`. No importa nada del servidor.
- La validación quita los espacios de los extremos. Primero revisa vacíos, luego el formato del correo y al final los largos.
- El formato del correo es `texto@dominio.algo`, sin espacios.
- La Server Action es `sendContactMessage`, en `app/acerca/actions.ts`. Recibe los tres campos más `website`, que es el campo trampa, y devuelve `ContactResult`.
- Los argumentos llegan del navegador. La acción comprueba que sean textos antes de usarlos.

Correo enviado:

| Campo     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| `from`    | `Arcade Vault <onboarding@resend.dev>`                                               |
| `to`      | `CONTACT_TO_EMAIL`                                                                   |
| `replyTo` | Correo del visitante                                                                 |
| `subject` | `[Arcade Vault] Mensaje de ` más el nombre, con los saltos de línea vueltos espacios |
| `text`    | Nombre, correo y mensaje, en texto plano                                             |

Textos del formulario:

| Caso                  | Texto                               |
| --------------------- | ----------------------------------- |
| Campo vacío           | COMPLETA TODOS LOS CAMPOS           |
| Correo inválido       | ESCRIBE UN CORREO VÁLIDO            |
| Texto demasiado largo | EL TEXTO ES DEMASIADO LARGO         |
| Envío fallido         | NO SE PUDO ENVIAR. INTENTA DE NUEVO |
| Botón al enviar       | ENVIANDO…                           |

## Plan de implementación

Antes de escribir código, leer `forms.md`, `server-actions.md`, `data-security.md` y `environment-variables.md` en `node_modules/next/dist/docs/app/guides/`.

1. **Dependencia y configuración.** Instalar `resend`. Crear `.env.example` con los dos nombres, sin valores. Agregar `!.env.example` a `.gitignore`, porque hoy `.env*` lo ignora. Prueba: `git status` muestra `.env.example`, y `npm run build` pasa.
2. **Llaves locales (lo hace el usuario).** Crear `.env.local` con la llave de Resend y el correo de destino. El destino debe ser el correo dueño de la cuenta de Resend. La llave nunca se pega en el chat. Prueba: `git status` no muestra `.env.local`.
3. **Validación.** Crear `lib/contact.ts` con los tipos, los límites y `validateContact()`. Prueba: el chequeo de tipos pasa.
4. **Server Action.** Crear `app/acerca/actions.ts` con `sendContactMessage()`. Si `website` trae texto, devuelve `{ ok: true }` sin enviar. Si falta una variable o Resend devuelve `error`, escribe el motivo en el log del servidor y devuelve `sendFailed`. El cliente de Resend se crea dentro de la función, para que el build no exija la llave. Prueba: el chequeo de tipos y `npm run build` pasan.
5. **Validación en el formulario.** En `components/ContactForm.tsx`, reemplazar `hasError` por un `ContactError | null` y usar `validateContact()`. Agregar `maxLength` a los campos. El error lleva el foco a su campo y sacude la tarjeta. El envío sigue simulado. Prueba: `abc` como correo muestra ESCRIBE UN CORREO VÁLIDO.
6. **Envío real.** Agregar el campo trampa y llamar a `sendContactMessage()`. Mientras espera, el botón queda deshabilitado con ENVIANDO… y los campos son de solo lectura. La terminal aparece solo con `ok: true`. Una excepción de red cuenta como `sendFailed`. Si el usuario sale de la página durante el envío, la respuesta tardía se ignora. Prueba: un mensaje válido llega a la bandeja.
7. **Documentación.** Actualizar en `CLAUDE.md` la línea del formulario simulado, la referencia a este spec y las dos variables. Actualizar el comentario inicial de `components/ContactForm.tsx`. Prueba: ninguno dice ya que el formulario no envía nada.

## Criterios de aceptación

**General**

- [x] `npm run build` termina sin errores, también sin las dos variables definidas.
- [x] `npx eslint app components lib` termina sin errores.
- [x] `npx --no-install next typegen && npx --no-install tsc --noEmit` termina sin errores.
- [x] `/acerca` no muestra errores en la consola al cargar ni al enviar.
- [x] A 375 px de ancho, `/acerca` no tiene scroll horizontal, con cada mensaje de error a la vista.

**Envío**

- [x] Un mensaje válido llega a `CONTACT_TO_EMAIL` con nombre, correo y mensaje.
- [x] Al pulsar Responder en ese correo, el destinatario es el correo del visitante.
- [x] Un mensaje con `<b>hola</b>` llega como texto literal, sin negritas.
- [x] Mientras envía, el botón dice ENVIANDO… y no se puede pulsar otra vez.
- [x] La terminal con GRACIAS y el nombre aparece solo después de que Resend acepta el correo.
- [x] ENVIAR OTRO MENSAJE muestra el formulario vacío.

**Validación**

- [x] Un campo vacío, o solo con espacios, muestra COMPLETA TODOS LOS CAMPOS y no hace ninguna petición.
- [x] El correo `abc` muestra ESCRIBE UN CORREO VÁLIDO, pone el foco en ese campo y no hace ninguna petición.
- [x] Los campos no aceptan más de 80, 254 y 2000 caracteres.
- [x] Llamar a la acción con datos inválidos, sin pasar por el formulario, devuelve un error y no envía correo.

**Fallos**

- [x] Con una llave inválida se ve NO SE PUDO ENVIAR. INTENTA DE NUEVO, y los tres campos conservan su texto.
- [x] Sin `RESEND_API_KEY` o sin `CONTACT_TO_EMAIL` se ve el mismo error, y el log del servidor nombra la variable que falta.
- [x] Sin conexión se ve el mismo error, y se puede reintentar.
- [x] Salir de `/acerca` durante el envío y volver muestra el formulario vacío, sin error ni terminal.

**Seguridad**

- [x] Con el campo trampa lleno se ve la terminal, pero no se envía ningún correo.
- [x] El campo trampa no se ve, no recibe foco con Tab y no lo anuncia un lector de pantalla.
- [x] Buscar el valor de la llave y del correo de destino en `.next/static` no da resultados.
- [x] `.env.local` no aparece en `git status`, y `.env.example` no tiene valores reales.

## Decisiones

- **Sí:** `RESEND_API_KEY`. Es el nombre de la guía de Resend y sirve en cualquier host. **No:** leer `resend-api-key-value`, porque hosts como Vercel no aceptan guiones.
- **Sí:** `onboarding@resend.dev` como remitente. No pide DNS. **No:** dominio propio, porque va en otro spec.
- **Sí:** solo el aviso al equipo. **No:** confirmación al visitante, porque exige dominio verificado y permitiría mandar correos a terceros.
- **Sí:** destino en `CONTACT_TO_EMAIL`. **No:** fijo en el código, porque quedaría a la vista en el repositorio.
- **Sí:** honeypot y largos máximos. **No:** límite por IP en memoria, porque se pierde al reiniciar y no se comparte entre servidores.
- **Sí:** el honeypot responde como éxito. Así el bot no sabe que fue detectado.
- **Sí:** formato simple de correo, sin librería. **No:** Zod, porque son solo tres campos.
- **Sí:** error genérico y campos llenos. El motivo real queda solo en el log del servidor.
- **Sí:** Server Action. **No:** Route Handler, porque solo este formulario la usa.
- **Sí:** correo en texto plano. Evita que el visitante inyecte HTML. **No:** plantilla con React.
- **No:** clave de idempotencia. El botón deshabilitado evita el doble envío, y un aviso repetido no causa daño.
- **Sí:** solo el SDK. **No:** plugin ni MCP de Resend, porque la app no los necesita y dan acceso a toda la cuenta.
- **Sí:** este spec reemplaza lo que el SPEC 02 dice sobre el contacto simulado. También reemplaza que el correo acepte cualquier texto. El SPEC 02 no se edita, porque ya está implementado.

## Riesgos

| Riesgo                                                                               | Mitigación                                                                                       |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| El remitente de prueba solo entrega al dueño de la cuenta de Resend.                 | `CONTACT_TO_EMAIL` debe ser ese correo. Producción espera al spec del dominio.                   |
| Un ataque dirigido gasta la cuota de Resend.                                         | Se acepta por ahora. El límite por IP o un CAPTCHA van en otro spec.                             |
| Resend acepta el correo, pero cae en spam o rebota.                                  | Revisar la carpeta de spam y el panel de Resend. La terminal solo confirma que Resend lo aceptó. |
| Un gestor de contraseñas llena el campo trampa y se pierde un mensaje real.          | Usar `autoComplete="off"` y probar con el autocompletado del navegador.                          |
| Next.js oculta la ruta sin desmontarla, y una respuesta tardía cambia el formulario. | Ignorar la respuesta si hubo un reinicio después de enviar.                                      |

## Lo que **no** está en este spec

- Dominio propio y remitente de producción.
- Confirmación al visitante.
- Límite por IP y CAPTCHA.
- Guardado de mensajes.
- Plugin, MCP y webhooks de Resend.

Cada uno, si llega, va en su propio spec.

<!-- Claude Touch This: spec created via /spec -->
