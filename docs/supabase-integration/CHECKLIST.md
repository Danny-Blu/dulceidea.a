# Integración Supabase — checklist

## Estado

- [x] Revisar el proyecto y validar el PDF. `docs/ER-CRUD/ER-CRUD.pdf`: 5 páginas; texto extraído y tablas/relaciones inspeccionadas visualmente.
- [x] Documentar el modelo y su correspondencia con la aplicación. Ver `ANALISIS.md`; se distingue lo declarado por el PDF de las decisiones de implementación.
- [x] Identificar el proyecto remoto académico y enlazarlo mediante CLI. El destino de esta etapa es el Supabase original Dulce Idea (`iyhdpqzcjhrkennaqsqv`); la CLI quedó enlazada a ese ref. El proyecto Dulce Idea Demo existe por una etapa anterior, pero no se utilizó ahora.
- [x] Aplicar y verificar las tres migraciones en el proyecto original. Ya estaban aplicadas; las consultas previas verificaron las siete tablas y RLS. No se ejecutaron migraciones en esta etapa.
- [x] Configurar el SDK y las variables de entorno. `@supabase/supabase-js`, `src/supabase.js`, `.env.example` y reglas de `.gitignore` están presentes; `.env.local` se excluye de Git.
- [x] Conectar los flujos de la aplicación con el repositorio, el panel de personal y la verificación anti-spam. Evidencia: `src/data/supabaseRepository.js`, `src/components/AdminPanel.jsx`, `src/components/TurnstileChallenge.jsx`, `supabase/functions/submit-quote/index.ts` y `src/App.jsx`; esto solo acredita el cableado local.
- [x] Probar el CRUD disponible del catálogo en el panel con datos `ACADEMIC DEMO`: altas, lectura, edición y desactivación de categoría, producto, bizcocho y relleno. La UI no ofrece borrado físico; disponibilidad sigue pendiente.
- [x] Ejecutar lint y compilación local. `npm run lint` pasó; `npm run build` pasó con advertencia de Vite por el chunk JavaScript minificado de 646.81 kB (>500 kB).
- [x] Verificar persistencia y flujo de solicitudes con rol staff en Supabase Cloud. La cuenta autorizada `admin@dulceidea.bo` inició sesión; las operaciones de solicitudes persistieron y se comprobó el trigger de cupos.
- [ ] Completar el CRUD de disponibilidad, permisos anon/authenticated y la comprobación desde el hostname publicado. La función está desplegada y activa; el envío local vía Turnstile ya se verificó desde `localhost`.
- [x] Documentar ejecución y pendientes. Ver este archivo, `ANALISIS.md`, `SUPABASE_SETUP.md` y `README.md`.

## Matriz CRUD por entidad

Las filas de catálogo registran verificaciones realizadas con fixtures académicas en Cloud; disponibilidad y otras operaciones sin marcar permanecen pendientes. FAQ sigue siendo contenido estático y no forma parte del CRUD del PDF.

| Entidad | CREATE | READ | UPDATE | DELETE |
|---|---|---|---|---|
| Categoría | `academic-demo-category`: verificada en Cloud | Leída tras guardar/recargar | Editada y persistida | Desactivada en Cloud; no hay borrado físico en UI |
| Producto | `academic-demo-product`: verificado en Cloud | Leído tras guardar/recargar | Editado y persistido; se corrigió el campo opcional `badge` | Desactivado en Cloud; no hay borrado físico en UI |
| Sabor base | `academic-demo-base`: verificado en Cloud | Leído tras guardar/recargar | Editado y persistido | Desactivado en Cloud; no hay borrado físico en UI |
| Relleno | `academic-demo-filling`: verificado en Cloud | Leído tras guardar/recargar | Editado y persistido | Desactivado en Cloud; no hay borrado físico en UI |
| Producto–sabor base (N:M) | Selección académica guardada por `admin_save_product` | Relación visible al editar el producto | Guardado del producto persistió | No se probó eliminación aislada de la relación |
| Disponibilidad | Local: `saveAvailability`. Cloud: [ ] | Local: consulta pública de hoy en adelante y lectura administrativa. Cloud: [ ] | Local: cambia capacidad/estado; el trigger deriva el semáforo. Cloud: [ ] | Local: borrado impedido si hay pedidos confirmados. Cloud: [ ] |
| Solicitud de cotización | Local: RPC `submit_quote`, siempre `pending`. Cloud: [ ] | Local: solo consulta administrativa. Cloud: [ ] | Local: personal actualiza campos/estado; trigger gestiona cupo. Cloud: [ ] | Local: personal; trigger libera cupo confirmado. Cloud: [ ] |

## Reglas acordadas y comprobación del SQL local

- Solicitud pública `pending`; no descuenta cupos hasta transición a `confirmed`.
- Estados permitidos por constraint: `pending`, `confirmed`, `cancelled`; una solicitud cancelada no se puede reabrir.
- Confirmar reserva un cupo de forma transaccional; cancelar o borrar una solicitud confirmada lo libera. La confirmación falla si la fecha no está publicada o está llena.
- Relación muchos-a-muchos producto–sabor base en `product_flavor_bases`.
- RLS habilitada en las siete tablas del proyecto original. El panel con staff pudo leer solicitudes; no se probaron las restricciones con sesiones anon/authenticated.
- `submit_quote` no puede invocarse directamente por `anon`/`authenticated` después de la migración `000002`. La Edge Function requiere una verificación Turnstile válida, acción `quote` y hostname permitido antes de llamar a la RPC server-side.
- La Edge Function y el trigger `BEFORE INSERT` aceptan solo los cinco valores actuales del formulario; la estimación no acepta texto arbitrario del navegador y no se restringen filas históricas.
- La función pública valida catálogo y campos, calcula el estimado en servidor y devuelve solo identificador, estado y estimado.
- Operaciones administrativas protegidas por `app_metadata.role = "staff"` y políticas RLS. `admin@dulceidea.bo` fue creada manualmente por la usuaria y el rol se verificó mediante Supabase Auth Admin API.
- Las migraciones están aplicadas tanto en el original como en el proyecto separado de una etapa anterior; esta tarea operó exclusivamente en el original. La lectura del panel autenticado prueba acceso staff, pero no sustituye pruebas anon/authenticated.

## Evidencia, límites y siguiente acción

- El preflight de solo lectura confirmó que `admin@dulceidea.bo` existía, las 18 IDs de fixtures estaban libres, las cuatro fechas no colisionaban y las referencias de catálogo estaban presentes.
- `supabase/academic-fixtures.sql` se ejecutó en `iyhdpqzcjhrkennaqsqv`; verificación posterior confirmó 18 solicitudes ficticias y fechas con 7/8, 3/8, 0/8 y “A confirmar”. La usuaria borró el primer conjunto; no se restauraron solicitudes anteriores y el mismo seed idempotente volvió a cargar solo fixtures.
- En el panel local se verificaron lectura de fixtures, edición persistente de notas, confirmación y cancelación. Consultas de solo lectura probaron el contador de 2 cupos reservados tras confirmar y 1 tras cancelar.
- La CLI quedó enlazada al proyecto original. No se ejecutaron operaciones contra el proyecto Dulce Idea Demo durante esta etapa.
- CRUD de catálogo: se crearon, editaron, releyeron y desactivaron únicamente cuatro registros `academic-demo-*`; los datos iniciales no se alteraron. Los registros de prueba permanecen inactivos. La UI no implementa borrado físico.
- Durante la prueba se corrigió el mapeo de `badge: null` para que un producto sin insignia se pueda editar y se corrigió el patrón de IDs que Chromium rechazaba.
- La Edge Function `submit-quote` figura activa (versión 2) en el proyecto original. `TURNSTILE_SECRET_KEY` y `TURNSTILE_ALLOWED_HOSTNAMES` aparecen entre los nombres de secretos; no se leyeron sus valores.
- Cloudflare documenta el error 110200 como dominio no autorizado. La apertura por `127.0.0.1` falló; al servir Vite en `localhost`, el widget generó token usando la clave real ya configurada.
- Se envió la solicitud `ACADEMIC DEMO - Prueba local Turnstile` para el 2026-12-07. `submit-quote` respondió correctamente y el panel mostró una única solicitud `pending`; no se consumieron cupos.
- No se verificaron las variables de GitHub Pages ni un envío desde el hostname publicado. No se desplegó, reconfiguró ni migró ningún recurso durante esta revisión.
- `npm run lint` pasó y `npm run build` pasó; Vite reportó un chunk minificado de 646.81 kB (>500 kB).
- `npm exec oxlint -- supabase/functions/submit-quote/index.ts` pasó. Deno no está instalado, por lo que no se ejecutó `deno check`; tampoco se validó SQL contra Cloud.
- El administrador académico elegido es `admin@dulceidea.bo`, no `admin@dulceidea.demo`; la usuaria creó la cuenta y se verificó `app_metadata.role = staff`. No se incluyeron contraseñas ni claves en el repositorio o la documentación.
- El seed es catálogo académico idempotente; no crea disponibilidad ni solicitudes. Las fechas sin fila se muestran “A confirmar”.
- **Siguiente acción:** verificar que la clave pública Turnstile corresponda al sitio y hostname reales, y que ese hostname coincida con el permitido por la Edge Function; luego repetir el envío desde el origen autorizado. No hace falta aplicar migraciones ni desplegar la función de nuevo para esta prueba. No usar el proyecto Demo.
