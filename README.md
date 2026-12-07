# Dulce Idea

Sitio de pastelería construido con React, JavaScript/JSX y Vite. Conserva la identidad visual existente y utiliza Supabase como fuente de datos para el catálogo, la disponibilidad y las solicitudes de cotización.

## Requisitos

- Node.js y npm.
- Variables locales `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_TURNSTILE_SITE_KEY` para los flujos conectados.

## Desarrollo y validación

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
# Completa .env.local localmente con las claves públicas del proyecto y de Turnstile.
npm run dev
```

Vite sirve el entorno local en `localhost` para que Turnstile reciba el hostname autorizado. No inicies el servidor con `--host 127.0.0.1`: ese hostname es distinto y puede causar el error 110200.

```powershell
npm run lint
npm test
npm run build
```

No uses claves `secret` ni `service_role` en el navegador, variables `VITE_*` o Git. `.env.local` está excluido por `.gitignore`; `.env.example` solo contiene marcadores.

## Demo en 4 pasos

1. **Explora el menú y las categorías.** En Inicio y en Menú & Sabores se muestran las categorías, productos y sabores activos cargados desde Supabase. Si todavía no hay disponibilidad publicada para una fecha, aparece como “A confirmar”.
2. **Arma una cotización.** En Cotizar & Disponibilidad, completa los cuatro pasos del `CotizadorWizard`: producto y ocasión; porciones y sabores; estilo y colores; fecha y datos de contacto. Las fechas pasadas y completas no se pueden elegir. Completa Turnstile para habilitar el envío.
3. **Envía la solicitud.** Al enviar, la app llama a la Edge Function `submit-quote`, que valida Turnstile y registra la solicitud. La app muestra el resumen y el rango estimado devuelto por el servidor, con acciones para abrir WhatsApp con el mensaje preparado o copiarlo.
4. **Revisa el resultado.** La solicitud se registra en `quote_requests` con estado `pending`; no reserva un cupo hasta que el personal la confirme desde Administración. El usuario ve la confirmación del registro y puede enviar el resumen por WhatsApp; el personal autorizado puede revisar y gestionar la solicitud en el panel.

## Supabase: estado y alcance

- Las tres migraciones están aplicadas y verificadas en el Supabase original Dulce Idea (`iyhdpqzcjhrkennaqsqv`).
- La Edge Function `submit-quote` está desplegada y activa; los secretos requeridos de Turnstile aparecen configurados. El error 110200 en `127.0.0.1` se resolvió sirviendo Vite en `localhost`; se verificó un envío local hasta el panel administrativo.
- La solicitud pública requiere un token Turnstile verificado por `supabase/functions/submit-quote`; la RPC de base no está disponible directamente a `anon`/`authenticated`.
- Las solicitudes públicas se registran como `pending`. Solo al confirmarlas desde el panel de personal se consume un cupo.
- Las fechas que no se publican en la tabla de disponibilidad aparecen como “A confirmar”. Las fechas académicas de prueba están identificadas en el proyecto y no representan disponibilidad real.
- La administración requiere una cuenta aprovisionada manualmente con `app_metadata.role = "staff"`. No se incluyen usuarios ni credenciales.
- El estado, las decisiones del modelo y las verificaciones pendientes están en [`docs/supabase-integration/CHECKLIST.md`](docs/supabase-integration/CHECKLIST.md), [`docs/supabase-integration/ANALISIS.md`](docs/supabase-integration/ANALISIS.md) y [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

## GitHub Pages

El workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) construye `dist` y la publica mediante GitHub Actions. Configura las variables Actions `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_TURNSTILE_SITE_KEY`, y selecciona **Settings → Pages → GitHub Actions**. El workflow falla deliberadamente si falta alguna variable.

La clave privada de Turnstile y la clave `service_role` deben existir solo como secretos de Supabase Edge Functions; nunca como variables Actions `VITE_*` ni en el repositorio.

La ruta base de Vite es `/dulceidea.a/` en `vite.config.js`; debe coincidir con el nombre del repositorio de GitHub Pages.

## Stack

- React y JavaScript/JSX
- Vite
- CSS local (sin Tailwind)
- `@supabase/supabase-js`
- Lucide React y `canvas-confetti`
