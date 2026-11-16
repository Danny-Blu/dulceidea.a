# Análisis ER/CRUD para Supabase

## Fuente y revisión

Fuente: [`docs/ER-CRUD/ER-CRUD.pdf`](../ER-CRUD/ER-CRUD.pdf), 5 páginas. Se comprobó que es un PDF válido, se extrajo el texto página por página y se renderizaron visualmente las cinco páginas. Las tablas de atributos y la cardinalidad `Categoría 1:N Producto` son legibles. El diagrama muestra como opcional la relación de `Producto` con `Solicitud de cotización`. El PDF describe la versión de origen; la integración local actual envía `product_id` cuando el cliente elige un producto específico.

El PDF describe un modelo propuesto, no un esquema ya desplegado. Se conserva esa distinción: los tipos y reglas que el PDF no especifica quedan expresamente pendientes, no se inventan como hechos.

## Modelo descrito por el PDF

En las tablas, “no especificado” significa que el documento no indica nulabilidad, default o restricción adicional. Toda PK es no nula por definición. Se separan las entidades para poder rastrear las páginas de origen.

### Categoría — página 2

| Atributo | Tipo propuesto | PK/FK/NULL/default y restricción según PDF |
|---|---|---|
| `id` | `text` | PK; no nulo; ejemplo de ID existente: `tortas`. Default no especificado. |
| `title` | `text` | Nulabilidad/default no especificados. |
| `subtitle` | `text` | Nulabilidad/default no especificados. |
| `description` | `text` | Nulabilidad/default no especificados. |
| `price_from` | `numeric(10,2)` | Nulabilidad/default y restricciones de rango no especificados. |
| `servings` | `text` | Nulabilidad/default no especificados. |
| `lead_time` | `text` | Nulabilidad/default no especificados. |
| `image_url` | `text` | Nulabilidad/default no especificados. |
| `tag` | `text` | Nulabilidad/default no especificados. |

### Producto — página 2

| Atributo | Tipo propuesto | PK/FK/NULL/default y restricción según PDF |
|---|---|---|
| `id` | `text` | PK; no nulo; identificador tipo slug. Default no especificado. |
| `name` | `text` | Nulabilidad/default no especificados. |
| `category_id` | `text` | FK a `categoria.id`; nulabilidad/default no especificados. |
| `description` | `text` | Nulabilidad/default no especificados. |
| `price_from` | `numeric(10,2)` | Nulabilidad/default y restricciones de rango no especificados. |
| `servings` | `text` | Nulabilidad/default no especificados. |
| `lead_time` | `text` | Nulabilidad/default no especificados. |
| `badge` | `text` | Nullable explícito; default no especificado. |
| `image_url` | `text` | Nulabilidad/default no especificados. |
| `ingredients_highlight` | `text` | Nulabilidad/default no especificados. |

### FlavorBase y FlavorFilling — página 3

El PDF propone dos tablas independientes:

| Entidad | Atributo | Tipo propuesto | PK/FK/NULL/default |
|---|---|---|---|
| `FlavorBase` | `id` | `text` | PK; no nulo; default no especificado. |
| | `name`, `description`, `tag`, `color_hex` | `text` | Nulabilidad/default no especificados. |
| `FlavorFilling` | `id` | `text` | PK; no nulo; default no especificado. |
| | `name`, `description`, `tag` | `text` | Nulabilidad/default no especificados. |

El catálogo local contiene `flavorsAvailable` por producto. Se acordó persistir esa relación como muchos-a-muchos entre productos y sabores base. Los rellenos siguen siendo un catálogo independiente porque el formulario actual no los restringe por producto.

### Solicitud de cotización — página 3

Entidad propuesta por el PDF. La aplicación local actual crea solicitudes mediante una función RPC; esa operación aún no se ha verificado contra Cloud.

| Atributo | Tipo propuesto | PK/FK/NULL/default y regla según PDF |
|---|---|---|
| `id` | `uuid` | PK; no nulo; generado por servidor. Default SQL concreto no especificado. |
| `product_type` | `text` | Puede ser genérico y no corresponder a un producto; nulabilidad/default no especificados. |
| `occasion`, `servings` | `text` | Nulabilidad/default no especificados. |
| `flavor_base`, `flavor_filling` | `text` | Se conservan como instantáneas de texto para solicitudes históricas; se agregan IDs opcionales para validar las opciones de catálogo sin impedir combinaciones personalizadas existentes. |
| `style_theme`, `color_palette` | `text` | Nulabilidad/default no especificados. |
| `event_date` | `date` | Obligatoria en el formulario. |
| `cake_message` | `text` | Nullable explícito. |
| `client_name` | `text` | Obligatorio en el formulario. |
| `client_phone` | `text` | Nullable explícito. |
| `extra_notes` | `text` | Nullable explícito; minimizar datos sensibles. |
| `estimate_min`, `estimate_max` | `numeric(10,2)` | El frontend calcula el estimado; no es autoritativo y debe validarse en servidor. Nulabilidad/default no especificados. |
| `status` | `text` | Valores acordados: `pending`, `confirmed`, `cancelled`; la solicitud pública se crea como `pending`. |
| `created_at` | `timestamptz` | Propuesto; generación en servidor indicada, default SQL concreto no especificado. |
| `product_id` | `text` | FK nullable a `Producto`; se guarda cuando la solicitud proviene de un diseño específico. `product_type` conserva el ID de categoría para cotizaciones genéricas. |

### Disponibilidad — página 4

| Atributo | Tipo propuesto | PK/FK/NULL/default y restricción según PDF |
|---|---|---|
| `id` | `uuid` | PK; no nulo; default no especificado. |
| `available_date` | `date` | `UNIQUE`; nulabilidad/default no especificados. |
| `capacity` | `integer` | Obligatoria, positiva; default `8` para nuevas fechas según el criterio acordado. |
| `reserved_count` | `integer` | Obligatoria, default `0`, siempre entre cero y capacidad; solo triggers transaccionales la modifican. |
| `status` | `text` | `unconfirmed` si la fecha requiere confirmación; en fechas confirmadas se calcula: `busy` al llegar a cero, `few` con 1–3 cupos y `available` con más de 3. |
| `updated_at` | `timestamptz` | Obligatoria; default del servidor y actualización automática por trigger. |

La fecha de una solicitud debe contrastarse con disponibilidad en servidor; el PDF no establece una FK para `event_date` ni un flujo inequívoco que convierta una solicitud en reserva.

## Relaciones y eliminaciones — páginas 4–5

- `Categoría 1:N Producto`, con FK `Producto.category_id → Categoría.id`.
- `Producto`–`Solicitud`: referencia opcional propuesta; el `product_type` genérico debe conservarse.
- Producto–sabores base: muchos-a-muchos mediante tabla intermedia; rellenos son un catálogo independiente conforme al formulario existente.
- Solicitud–disponibilidad: no se añade FK por fecha para que una solicitud `pending` pueda pedir una fecha aún no publicada; la confirmación valida la fila y descuenta un cupo de forma atómica.
- No se especifica cascada SQL. El PDF recomienda evitar borrar productos/sabores referenciados y preferir desactivación; para solicitudes se debe respetar retención, y disponibilidad debe revisarse contra solicitudes vinculadas.

## Acceso CRUD propuesto — página 5

El PDF declara que no hay roles/autenticación en frontend y que los siguientes permisos son propuestas:

| Entidad | Crear | Leer | Actualizar | Eliminar |
|---|---|---|---|---|
| Categoría | Personal autorizado | Público: activos | Personal autorizado | Personal autorizado; preferir desactivar si está referenciada |
| Producto | Personal autorizado | Público: activos | Personal autorizado | Personal autorizado; evitar si hay solicitudes |
| Sabores | Personal autorizado | Público: activos | Personal autorizado | Personal autorizado; preferir desactivar si se usó |
| Solicitud | Visitante con validación | Personal; cliente propietario solo si se incorpora identidad | Personal; cliente bajo flujo definido | Personal según retención |
| Disponibilidad | Personal autorizado | Público: estado no sensible | Personal con validación transaccional | Personal; revisar solicitudes vinculadas |

Requisitos de seguridad del PDF: RLS en tablas expuestas; lectura pública limitada a catálogo activo y disponibilidad no sensible; no exponer solicitudes ajenas; administración solo por personal autenticado y autorizado; no confiar en React; nunca exponer `service_role`; validar y descontar capacidad transaccionalmente al confirmar; recalcular importes en servidor; minimizar datos personales.

La matriz no define cómo identificar/autenticar al personal autorizado ni cómo aprovisionar sus roles. No se asignará permiso de administración a todo usuario autenticado ni se permitirá que el propio usuario se eleve a ese rol.

## Correspondencia PDF → aplicación → estado

| Página PDF | Entidad/operación | Archivos y método local | Estado Cloud |
|---|---|---|---|
| 2 | Categorías y productos | `CategoriesSection.jsx`, `MenuSection.jsx`, `supabaseRepository.js`; administración desde `AdminPanel.jsx`. | No probado. |
| 3 | Bizcochos y rellenos | `FlavorsSection.jsx`, `CotizadorWizard.jsx`, `supabaseRepository.js`; relación de bases mediante `product_flavor_bases`. | No probado. |
| 3, 5 | Crear solicitud; personal lee/actualiza/elimina | `CotizadorWizard.jsx` → `submitQuote` → RPC `submit_quote`; panel administrativo mediante `getAdminData`, `updateQuoteRequest`, `deleteQuoteRequest`. | Lectura, edición, confirmación y cancelación de fixtures verificadas en el proyecto original; envío público y borrado no probados. |
| 4, 5 | Disponibilidad pública y administración | `AvailabilitySection.jsx`, `App.jsx`, `AdminPanel.jsx`; métodos `getPublicData`, `saveAvailability`, `setAvailabilityActive`. | Cupos y transiciones confirmación/cancelación verificadas con fixtures. CRUD administrativo de disponibilidad no probado. |
| 5 | Roles, permisos y RLS | `supabase/migrations/20261116000000_initial_schema.sql`; personal identificado por `app_metadata.role`. | RLS está habilitado; la cuenta staff autenticada pudo consultar y actualizar fixtures. Acceso anon/authenticated aún no probado. |

### Diferencias relevantes respecto al PDF y a la demo anterior

- El PDF representa el modelo propuesto; no acredita el esquema desplegado.
- La UI previa utilizaba disponibilidad demostrativa local. La integración retira esos cupos inventados: solo fechas publicadas en `availability` reciben semáforo; las demás aparecen “A confirmar”. El seed no crea fechas.
- El formulario ahora registra localmente una solicitud `pending` mediante RPC y conserva el resumen/acción de WhatsApp. La solicitud no consume capacidad hasta que personal la confirma.
- Catálogo, sabores y disponibilidad son leídos desde Supabase en los flujos conectados. Si faltan configuración o tablas remotas, esas páginas muestran estado de error; no hay fallback al catálogo estático.
- Las preguntas frecuentes permanecen estáticas y su filtro sigue siendo local; no se añade una entidad FAQ al esquema.
- Se mantiene la identidad visual y las etiquetas comerciales del sitio; `quote_base_price` separa el cálculo del cotizador de `price_from`.

## Decisiones acordadas y traducción técnica

- **Acceso de personal:** cuentas Auth se aprovisionan manualmente. El único rol reconocido es `app_metadata.role = 'staff'`, no `user_metadata`. La usuaria eligió `admin@dulceidea.bo`, creó la cuenta manualmente y se verificó el rol staff en el proyecto original.
- **Solicitudes:** la función `submit_quote` crea siempre `pending`; no existe acceso público directo de lectura o inserción en la tabla. Solo personal lee, actualiza o elimina solicitudes.
- **Estados/cupos:** constraint limita el estado a `pending`, `confirmed` y `cancelled`. Un trigger descuenta un cupo solo al pasar a `confirmed`; cancelar o borrar una solicitud confirmada lo restituye. Una solicitud cancelada no se puede reabrir. La transacción falla si no hay una fecha publicada, si requiere confirmación o si no quedan cupos.
- **Producto y sabores:** `product_type` identifica la categoría; `product_id` es opcional. Bizcochos por producto usan relación N:M. Los rellenos son un catálogo independiente y se permite texto personalizado conforme al flujo existente.
- **Disponibilidad:** una fecha nueva inicia con capacidad 8 y contador 0; el trigger deriva `available`, `few` (1–3 restantes) o `busy` (0). Las fechas sin fila o `unconfirmed` no se anuncian como disponibilidad real.
- **Privacidad y RLS:** RLS se habilita en todas las tablas. La lectura anónima se limita al catálogo activo y disponibilidad actual/futura. Las solicitudes quedan fuera de lectura pública. La RPC devuelve a la Edge Function ID, estado, estimado y fecha de creación; esa respuesta no contiene datos personales.
- **Estimados y validación:** `submit_quote` valida campos, fechas y referencias del catálogo y calcula `estimate_min/max` en servidor a partir de `quote_base_price`; el frontend no fija el resultado guardado.
- **Retención:** personal puede borrar solicitudes según el alcance académico; no se inventa un plazo. El panel desactiva categorías/productos/sabores en lugar de ofrecer borrado físico.

## Revisión local y aplicación de las migraciones

Las migraciones se revisaron estáticamente y ya constaban aplicadas en el proyecto original. En esta etapa solo se ejecutó el seed de datos ficticios `supabase/academic-fixtures.sql`; no se cambió el esquema:

- `20261116000000_initial_schema.sql` crea catálogo, disponibilidad, solicitudes, índices y relación N:M; define las restricciones de estado, las funciones RPC y los triggers de capacidad; habilita RLS y concede permisos explícitos.
- `20261116000001_seed_catalog.sql` carga catálogo de ejemplo con `ON CONFLICT DO NOTHING`; no inserta usuarios, solicitudes ni disponibilidad.
- `20261116000002_quote_submission_hardening.sql` valida porciones en nuevas inserciones con un trigger (sin bloquear actualizaciones de filas históricas) y revoca `EXECUTE` de `submit_quote` a `PUBLIC`, `anon` y `authenticated`; solo `service_role` puede invocarla.
- `supabase/seed.sql` documenta que el catálogo se carga desde la migración de seed; `supabase/config.toml` configura ese archivo para seeds locales. `supabase/academic-fixtures.sql` crea solo solicitudes y fechas ficticias; no es una migración.
- `supabase/functions/submit-quote/index.ts` verifica token, acción, hostname y una allowlist exacta de porciones antes de llamar a `submit_quote` con la clave de servicio en servidor; `verify_jwt = false` se compensa con la validación obligatoria del desafío.
- La revisión estática indica que las reglas solicitadas están representadas en el SQL, pero no prueba sintaxis/ejecución en Postgres, políticas efectivas ni comportamiento con roles reales. Eso requiere verificación posterior en Cloud.
- Turnstile mitiga envíos automatizados, pero no es un límite estricto por IP; la función, hostname permitido y claves aún deben configurarse/desplegarse antes de producción.

## Estado de Supabase Cloud y siguiente acción

El proyecto académico objetivo es el Supabase original Dulce Idea (`iyhdpqzcjhrkennaqsqv`); la CLI quedó enlazada a ese ref. Las tres migraciones ya estaban aplicadas y no se ejecutaron nuevas. La cuenta `admin@dulceidea.bo` fue creada por la usuaria y su rol `staff` quedó verificado. El panel mostró las 18 solicitudes ficticias; la edición, confirmación y cancelación persistieron. Una consulta de solo lectura verificó estados y cupos: 7/8 disponibles, 3/8 pocos, 0/8 ocupada y una fecha “A confirmar”. Tras la prueba transaccional, la solicitud de prueba quedó cancelada y su cupo fue restaurado.

La usuaria informó que eliminó las solicitudes que se habían cargado inicialmente; no se restauraron registros previos. Se cargaron de nuevo solo fixtures académicas, con IDs fijos e inserción idempotente. El proyecto Dulce Idea Demo no se utilizó durante esta etapa.

**Siguiente acción:** completar, si se requiere, las pruebas de CRUD de catálogo/disponibilidad, permisos anon/authenticated y envío público mediante Turnstile/Edge Function. No ejecutar migraciones adicionales sin necesidad y autorización. La guía está en `SUPABASE_SETUP.md` y el estado en `CHECKLIST.md`.
