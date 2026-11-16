# Integración Supabase — configuración y estado

## Estado actual

El proyecto académico utiliza el Supabase original Dulce Idea (`iyhdpqzcjhrkennaqsqv`). Las tres migraciones ya estaban aplicadas allí y las siete tablas con RLS fueron verificadas en etapas previas. En esta etapa se probaron operaciones de solicitudes y cupos con fixtures ficticias y el rol staff. El proyecto separado Dulce Idea Demo existe por una etapa anterior, pero no se utilizó ni modificó ahora.

| Elemento | Estado verificado |
|---|---|
| Aplicación | `src/supabase.js`, `src/data/supabaseRepository.js`, `src/components/AdminPanel.jsx` y `src/App.jsx` conectan los flujos localmente. |
| SDK / CLI | `@supabase/supabase-js` y Supabase CLI están declarados en `package.json`; la CLI verificada previamente fue `3.1.0`. |
| Configuración CLI | `supabase/config.toml` existe. La CLI quedó enlazada localmente al proyecto original `iyhdpqzcjhrkennaqsqv`. |
| Migraciones locales | Existen `20261116000000_initial_schema.sql`, `20261116000001_seed_catalog.sql` y `20261116000002_quote_submission_hardening.sql`; el seed no crea fechas ni solicitudes. |
| Migraciones Cloud | Las tres migraciones están aplicadas al proyecto original. El seed de catálogo se aplicó mediante migración; las fixtures académicas de solicitudes y disponibilidad están en `supabase/academic-fixtures.sql`. |
| Variables | `.env.example` contiene placeholders de variables públicas; `.env.local` se mantiene local e ignorado. No se muestran valores aquí. |
| Auth de personal | El panel comprueba `app_metadata.role = "staff"`. `admin@dulceidea.bo` fue creada manualmente por la usuaria; la asignación del rol se verificó en el proyecto original. No se almacenó su contraseña. |
| Fixtures académicas | 18 solicitudes identificadas como `ACADEMIC DEMO`; estados finales: 1 `pending`, 14 `confirmed`, 3 `cancelled`. Cuatro fechas demuestran verde, amarillo, rojo y “A confirmar”. |
| Anti-spam | `submit-quote` está desplegada y activa en el proyecto original; los nombres de los secretos requeridos de Turnstile aparecen configurados. La prueba local en `localhost` completó Turnstile y registró una solicitud académica visible en el panel. No se muestran valores secretos. |
| Servicios locales | No se inició Docker ni Supabase local. |

## Configuración local

Instala dependencias y crea el archivo local de variables:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Completa `.env.local` localmente con la URL del proyecto y su clave **publishable**:

| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase Cloud. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública `publishable`; puede estar en el navegador. La seguridad depende de RLS, políticas y permisos. |
| `VITE_TURNSTILE_SITE_KEY` | Clave pública del widget Turnstile; no es un secreto. |

`.gitignore` excluye `.env`, los archivos `.env.*` salvo `.env.example` y `supabase/.temp/`. **Nunca** incluyas una clave `secret`, `service_role`, contraseña de base de datos o token CLI en variables `VITE_*`, el navegador, el repositorio o esta documentación.

El cliente centralizado está en `src/supabase.js`. Exporta `supabase` cuando ambas variables existen; si faltan, exporta `null` y `isSupabaseConfigured` es `false`. Las páginas de catálogo y cotización muestran un estado de error y permiten reintentar cuando no pueden cargar los datos.

## Integración local implementada

- `src/data/supabaseRepository.js`: lectura pública, envío de solicitudes y métodos administrativos.
- `src/components/AdminPanel.jsx`: acceso de personal y formularios de gestión.
- `src/App.jsx` y componentes de menú, sabores, calendario y cotizador: conectados a datos remotos sin cambiar la identidad visual.
- `supabase/migrations/20261116000000_initial_schema.sql`: esquema, funciones, triggers, permisos y RLS.
- `supabase/migrations/20261116000001_seed_catalog.sql`: catálogo académico idempotente, sin disponibilidad ficticia.
- `supabase/migrations/20261116000002_quote_submission_hardening.sql`: restringe porciones permitidas y revoca la llamada directa pública a `submit_quote`.
- `supabase/functions/submit-quote/index.ts`: verifica Turnstile y llama a `submit_quote` en servidor.
- `src/components/TurnstileChallenge.jsx`: integra el widget sin sustituir el diseño del formulario.
- Las solicitudes públicas se crean como `pending`; el trigger reserva cupo solo al pasar a `confirmed`. La cancelación libera el cupo.
- El multiplicador de estimación solo acepta las cinco opciones de porciones del formulario; la constraint también protege inserciones desde RPC.

La integración se verificó parcialmente en Cloud: lectura/actualización/confirmación/cancelación de solicitudes y ajuste/restauración transaccional de cupos con datos ficticios. Se probaron en el panel las altas, ediciones y desactivaciones de categoría, producto, bizcocho y relleno mediante IDs `academic-demo-*`; la UI no ofrece borrado físico. El CRUD de disponibilidad, los límites anon/authenticated y el envío público mediante Edge Function siguen pendientes.

## Proyecto enlazado y estado remoto

```powershell
npm exec supabase -- projects list
```

La CLI está enlazada al proyecto original Dulce Idea (`iyhdpqzcjhrkennaqsqv`). Las tres migraciones ya constaban aplicadas. Se verificó la cuenta `admin@dulceidea.bo`, su rol `staff` y el acceso al panel local. Esta etapa no ejecutó migraciones ni modificó el esquema. El proyecto Dulce Idea Demo no se utilizó.

## Acceso de personal y privacidad

- El rol se verifica desde `app_metadata.role = "staff"`, que el usuario no puede asignarse mediante `user_metadata`.
- El acceso de interfaz no sustituye la seguridad de la base: las operaciones administrativas también dependen de RLS/permisos y de la comprobación de rol en funciones privilegiadas.
- Las solicitudes contienen datos personales. La política prevista permite leerlas, actualizarlas y borrarlas únicamente al personal autorizado; la función pública solo devuelve ID, estado y estimado.
- La RPC `submit_quote` ya no concede ejecución a `anon` ni a `authenticated` tras la migración `000002`; la Edge Function valida Turnstile y llama a la RPC usando `SUPABASE_SERVICE_ROLE_KEY` solo en servidor.
- Los nombres `TURNSTILE_SECRET_KEY` y `TURNSTILE_ALLOWED_HOSTNAMES` aparecen configurados en el proyecto original. `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` deben provenir del entorno seguro de Edge Functions. No se deben incluir valores en Git, chat o el bundle.
- `admin@dulceidea.bo` es la cuenta académica que la usuaria eligió expresamente; se creó manualmente y se verificó su `app_metadata.role = staff`. La contraseña no se leyó, guardó ni compartió.

## Protección de solicitudes públicas con Turnstile

El envío del formulario llama a la función `submit-quote`, no a la RPC directamente. La función verifica en Cloudflare Siteverify que el token sea válido, que su acción sea `quote` y que el hostname esté permitido. Luego usa `SUPABASE_SERVICE_ROLE_KEY` en el servidor para invocar la RPC. La migración `000002` revoca el permiso de ejecución de `submit_quote` a `PUBLIC`, `anon` y `authenticated`; no se debe volver a conceder desde la API pública.

La función está desplegada y activa en el proyecto original. El error 110200 se debía a abrir el sitio como `127.0.0.1`, hostname distinto del permitido. Vite ahora se configura para servir en `localhost`; con esa dirección el widget emitió un token y una solicitud `ACADEMIC DEMO` llegó al panel como `pending`.

Para desarrollo local, inicia Vite con `npm run dev` y usa la URL `http://localhost:5173/dulceidea.a/` (o el puerto que Vite indique). No uses `127.0.0.1`. La clave pública y los secretos reales permanecen sin cambios; no se añadieron hostnames ni se debilitaron las restricciones remotas. No se necesita volver a aplicar migraciones ni desplegar la función.

La función tiene `verify_jwt = false` porque es invocable por visitantes; la verificación Turnstile server-side es obligatoria y falla cerrada si faltan secretos o hostname permitido. Turnstile mitiga automatización, pero no es un límite estricto de solicitudes por IP. La función ya estaba desplegada y los nombres de los secretos requeridos aparecen configurados; no se leyeron valores.

## Verificaciones locales y pendientes

```powershell
npm exec supabase -- --version
npm run lint
npm run build
npm run dev
```

En esta verificación local, `npm run lint` terminó correctamente y `npm run build` terminó correctamente. Vite emitió una advertencia por el bundle JavaScript minificado de 646.81 kB, superior al umbral de 500 kB; no impidió la compilación. Los resultados están registrados también en `docs/supabase-integration/CHECKLIST.md`.

Permanecen pendientes el CRUD de disponibilidad, las pruebas de acceso anon/authenticated y la comprobación desde el hostname publicado. El envío local por `localhost` sí se verificó de extremo a extremo.

Turnstile reduce el spam automatizado, pero no es un límite estricto de solicitudes por IP. La verificación depende de una clave pública válida para el hostname servido y de que coincida con el hostname permitido por la Edge Function. La UI bloquea el envío si falta `VITE_TURNSTILE_SITE_KEY`.