# Configuración inicial de Supabase

## Estado

La preparación local está hecha para comenzar una integración con Supabase Cloud. No se inició ni instaló Docker, no se levantaron servicios locales y no se crearon tablas, migraciones ni cambios remotos.

| Elemento | Estado verificado |
|---|---|
| Sistema | Windows x64; Node informa `win32` / `x64` en esta sesión. El sistema reportó build `10.0.26200`. |
| Node.js / npm | Node `v24.21.0`; npm `11.19.0`. |
| Proyecto | React 19 + JavaScript/JSX + Vite; gestor npm. |
| Vite | `6.4.6` después de aplicar una actualización compatible de seguridad. |
| Supabase CLI | `3.1.0`, instalada como dependencia local de desarrollo (`supabase`). |
| SDK | `@supabase/supabase-js` `2.119.0`, dependencia de ejecución. |
| Estructura CLI | `supabase/config.toml` creada por `supabase init`; vínculo local verificado en `supabase projects list`. No se iniciaron servicios locales. |
| Autenticación | Completada. La CLI pudo consultar proyectos Cloud; el token permanece en el almacén local de Supabase CLI y no se copió al repositorio ni al documento. |
| Proyecto remoto / vínculo | Vinculado y activo: `Dulce Idea`, `iyhdpqzcjhrkennaqsqv`, región `us-west-2` (`ACTIVE_HEALTHY`). La lista de proyectos confirma `linked: true`. |
| URL y clave publicable | Configuradas en `.env.local` usando la URL del proyecto vinculado y su clave `publishable`. El valor de la clave no se imprime ni se incluye en el repositorio. |
| Git | La carpeta de trabajo no contiene metadatos Git (`git rev-parse` falló), por lo que no se pudo comprobar el seguimiento ni el diff. |

## Instalación y configuración local

La CLI se instaló como dependencia de desarrollo con `npm install --save-dev supabase`, el método adecuado para mantener la versión asociada al proyecto y ejecutar `npm exec supabase`. El SDK se añadió con `npm install @supabase/supabase-js`. `npm exec supabase -- init` generó `supabase/config.toml` sin arrancar contenedores.

La primera instalación reportó una vulnerabilidad alta en Vite `6.4.3`. Se ejecutó `npm audit fix` sin `--force`; npm actualizó Vite a `6.4.6`, dentro del rango configurado, y la auditoría final informó cero vulnerabilidades.

El proyecto usa las variables de entorno de Vite, disponibles en el cliente mediante `import.meta.env`:

| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase Cloud. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública `publishable` del proyecto. Esta clave se distribuye al navegador; la seguridad de los datos debe depender de RLS y políticas en Supabase, no de ocultar esta clave. |

La plantilla está en `.env.example`; `.env.local` ya contiene la configuración del proyecto seleccionado. `.env` y los nombres `.env.*` están excluidos por `.gitignore`, con excepción de `.env.example`, y `supabase/.temp/` también se excluye. Se verificó la existencia del archivo y la regla de exclusión sin leer ni imprimir sus valores. No usar nunca una clave `secret` o `service_role` en una variable `VITE_*` ni en código del navegador.

El cliente centralizado está en `src/supabase.js`. Exporta `supabase` solo cuando las dos variables están definidas; si faltan, exporta `null` para que importar el módulo no interrumpa la aplicación existente. También exporta `isSupabaseConfigured`. Ningún componente de negocio importa o utiliza todavía este cliente.

## Archivos creados o modificados

- `package.json` y `package-lock.json`: CLI, SDK y versión de Vite corregida.
- `supabase/config.toml`: configuración generada por `supabase init`; no se ha vinculado a Cloud.
- `.gitignore`: exclusión de `.env`, variantes `.env.*` salvo `.env.example`, y `supabase/.temp/`.
- `.env.example`: nombres de variables requeridos y marcadores no secretos.
- `.env.local`: valores del proyecto elegido, solo local e ignorado por Git; no se documentan sus valores.
- `src/supabase.js`: inicializador central del SDK, sin integrarlo todavía en flujos funcionales.
- `SUPABASE_SETUP.md`: estado, verificaciones y pasos pendientes.

## Autenticación y vínculo

La autenticación y el vínculo se completaron. El proyecto seleccionado es `Dulce Idea` (`iyhdpqzcjhrkennaqsqv`). La CLI confirmó `linked: true` y estado remoto `ACTIVE_HEALTHY`. El comando `projects api-keys` se ejecutó sin la opción `--reveal`; el script seleccionó exclusivamente la entrada de tipo `publishable` para escribir `.env.local`. No se consultó ni utilizó una clave secreta para inicializar el cliente.

```powershell
npm exec supabase -- projects list
npm exec supabase -- projects api-keys
```

El proyecto ya está vinculado. No volver a ejecutar `link` salvo que se cambie intencionalmente de proyecto. No copiar claves secretas al repositorio.

## Verificaciones realizadas

- `npm exec supabase -- --version`: `3.1.0`.
- `npm exec supabase -- init`: finalizó correctamente.
- `npm exec supabase -- projects list`: muestra el proyecto `Dulce Idea` con `linked: true` y estado activo.
- `npm exec supabase -- link --project-ref iyhdpqzcjhrkennaqsqv`: finalizó correctamente.
- `npm exec supabase -- projects api-keys`: se obtuvo el listado sin revelar claves secretas; solo se usó la clave de tipo `publishable` en `.env.local`.
- `npm run build`: correcto con la configuración del proyecto.
- `npm run lint`: correcto.
- Prueba aislada con Vite SSR: el módulo se carga sin variables de entorno y exporta `supabase = null`.
- Prueba con `.env.local`: el módulo crea el cliente y establece `isSupabaseConfigured` sin imprimir valores.
- `npm audit`: cero vulnerabilidades después de actualizar Vite a `6.4.6`.

## Comandos útiles

```powershell
npm exec supabase -- --version
npm exec supabase -- login
npm exec supabase -- projects list
npm exec supabase -- link --project-ref <PROJECT_REF>
npm run dev
npm run build
npm run lint
```

No ejecutar `supabase start`, `supabase db push`, `supabase db reset` ni comandos que creen o modifiquen recursos remotos para esta preparación inicial.

## Pendientes

La configuración inicial está completa. La integración funcional con la aplicación permanece pendiente por alcance: no se añadieron autenticación de usuarios, tablas, consultas, CRUD, migraciones ni cambios a la base de datos remota.