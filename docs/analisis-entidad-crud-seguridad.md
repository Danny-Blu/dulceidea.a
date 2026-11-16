# Análisis de entidad, operaciones CRUD y seguridad

## Descripción del sistema

Dulce Idea es una aplicación web pública de pastelería boutique, construida con React y Vite. Presenta catálogo, sabores, galería, información del proceso de compra y una agenda visual de disponibilidad. Su cotizador permite configurar un pedido, calcular un rango estimado y preparar un mensaje para WhatsApp. No se encontró conexión a base de datos, API propia, autenticación ni persistencia de solicitudes.

## Entidad principal: Solicitud de cotización

La entidad principal es la **solicitud de cotización**, entendida como el conjunto de especificaciones que el visitante completa en el cotizador. Es el flujo que convierte la exploración del catálogo en una petición comercial, y concentra la fecha, los datos de contacto y las preferencias del producto. En el estado actual es un formulario temporal del navegador; no se crea un registro persistente.

| Campo | Tipo de dato | Descripción | Obligatorio | Sensible |
|---|---|---|---|---|
| `productType` | Cadena (inferido; opciones en interfaz) | Producto o formato solicitado. | No especificado; inicia con un valor predeterminado. | No |
| `occasion` | Cadena (inferido; opciones en interfaz) | Ocasión del pedido. | No especificado; inicia con un valor predeterminado. | No |
| `servings` | Cadena (inferido; opciones en interfaz) | Tamaño o cantidad de porciones. | No especificado; inicia con un valor predeterminado. | No |
| `flavorBase` | Cadena (inferido; opciones en interfaz) | Sabor del bizcocho. | No especificado; inicia con un valor predeterminado. | No |
| `flavorFilling` | Cadena (inferido; opciones en interfaz) | Relleno principal. | No especificado; inicia con un valor predeterminado. | No |
| `styleTheme` | Cadena (inferido; opciones en interfaz) | Estilo decorativo elegido. | No especificado; inicia con un valor predeterminado. | No |
| `colorPalette` | Cadena (inferido; opciones en interfaz) | Paleta cromática solicitada. | No especificado; inicia con un valor predeterminado. | No |
| `eventDate` | Cadena de fecha `YYYY-MM-DD` (valor de `<input type="date">`) | Fecha requerida para el evento o entrega. | Sí en la interfaz (`required` y condición del botón). | No, aunque puede vincularse con la persona/evento |
| `cakeMessage` | Cadena (inferido) | Dedicatoria que se escribiría en el pastel. | No | Puede contener información personal, según el texto ingresado |
| `clientName` | Cadena (inferido) | Nombre y apellido de contacto. | Sí en la interfaz (`required` y condición del botón). | Sí: dato personal identificable |
| `clientPhone` | Cadena (inferido; campo `tel`) | Número de WhatsApp de contacto. | No | Sí: dato personal de contacto |
| `extraNotes` | Cadena (inferido) | Notas, referencia o detalles adicionales; el texto de ayuda menciona alergias. | No | Potencialmente sí; podría contener información de salud u otros datos personales |
| `estimate.min`, `estimate.max` | Número (inferido; calculado en el cliente) | Límites inferior y superior del presupuesto preliminar en Bs. | Derivado, no ingresado | No |

Los valores de selección y el estimado se calculan o mantienen en estado React. `orderSent` solo controla una vista de confirmación local: no es un estado persistido de la solicitud. No se identificaron identificador de registro, fecha de creación, estado comercial almacenado ni historial.

### Diagrama

```mermaid
classDiagram
  class SolicitudCotizacion {
    +string productType
    +string occasion
    +string servings
    +string flavorBase
    +string flavorFilling
    +string styleTheme
    +string colorPalette
    +string eventDate
    +string cakeMessage
    +string clientName
    +string clientPhone
    +string extraNotes
    +number estimateMin
    +number estimateMax
  }
```

## Matriz CRUD y permisos

No existen roles de usuario ni controles de autorización implementados. Los roles **Visitante/cliente** y **Personal autorizado del taller** que aparecen como propuesta no son cuentas ni permisos presentes en el sistema.

| Entidad o dato | Crear | Leer | Actualizar | Eliminar |
|---|---|---|---|---|
| Solicitud de cotización | Interfaz: visitante arma una solicitud temporal. Persistencia: no implementada. **Propuesta:** visitante crea una solicitud pendiente validada por servidor. | Interfaz: visitante ve los valores actuales de su formulario. No hay consulta de solicitudes anteriores. **Propuesta:** cliente propietario y personal autorizado. | Interfaz: visitante modifica valores antes de abrir WhatsApp. No hay actualización de un registro. **Propuesta:** cliente mientras esté pendiente; personal autorizado al gestionar el pedido. | No hay borrado de registro ni acción de limpiar todos los campos. **Propuesta:** cliente solicita cancelación; personal autorizado ejecuta y audita la eliminación conforme a una política de retención. |
| Datos de contacto y notas de la solicitud | Se capturan en estado local. No se guardan en la aplicación. **Propuesta:** solo el cliente los aporta; servidor valida y minimiza los datos. | Visibles en el formulario y se incorporan al texto del enlace de WhatsApp. No existe vista administrativa. **Propuesta:** cliente propietario y personal autorizado que atienda la solicitud. | El visitante puede editar los campos durante el formulario. No existe modificación persistida. **Propuesta:** cliente antes de confirmar; personal autorizado según el flujo acordado. | No hay borrado selectivo o mecanismo verificable de eliminación. **Propuesta:** cliente puede pedir supresión y el responsable la gestiona conforme a retención aplicable. |
| Disponibilidad del calendario | No implementado como operación; días y estados son datos estáticos. **Propuesta:** solo personal autorizado gestiona cupos mediante backend. | Lectura pública del calendario simulado. **Propuesta:** cualquier visitante puede consultar únicamente disponibilidad no confidencial. | No hay edición de cupos desde la interfaz. **Propuesta:** solo personal autorizado, con validación y registro de cambios en servidor. | No hay eliminación de cupos/fechas desde la interfaz. **Propuesta:** solo personal autorizado, con auditoría y reglas para pedidos existentes. |

**Estado real de las operaciones.** El cotizador permite componer y editar un borrador en memoria, calcular un estimado local y generar un enlace de WhatsApp; estas acciones no crean, consultan, modifican ni eliminan registros del sistema. El enlace abre un canal externo para que el visitante decida si envía el mensaje. La disponibilidad se lee de datos simulados y se valida en JavaScript. No hay CRUD persistente ni autorización de servidor. El estado del boletín en el pie de página también es temporal y no demuestra una suscripción real.

## Regla de seguridad indispensable

**Regla:** la disponibilidad y la confirmación de un cupo deben decidirse en el servidor; solo personal autorizado puede modificar la agenda, y el servidor debe volver a comprobar la capacidad al confirmar cada solicitud.

**Por qué es indispensable.** La disponibilidad constituye una regla comercial de integridad: una selección del cliente no debe reservar por sí sola ni permitir sobreasignar capacidad. El estado y las funciones del navegador pueden ser alterados y no constituyen una frontera de autorización.

**Código relacionado.** El calendario se construye a partir de listas fijas para septiembre de 2026 y `checkDateAvailability` bloquea fechas de esa lista, pero devuelve disponibilidad para fechas que no coinciden con septiembre de 2026. El cotizador vuelve a ejecutar esa comprobación en `handleFinish` y luego cambia únicamente `orderSent` a `true`; no hay llamada a un servicio de reservas. La sección de disponibilidad también selecciona fechas y cambia estado local. Véanse [`mockData.js`](../src/data/mockData.js#L648), [`mockData.js`](../src/data/mockData.js#L684), [`CotizadorWizard.jsx`](../src/components/CotizadorWizard.jsx#L54) y [`AvailabilitySection.jsx`](../src/components/AvailabilitySection.jsx#L19).

**Estado actual: no puede verificarse como control seguro y no está implementada como autorización.** La validación funciona como ayuda de interfaz, pero no existe servidor que confirme ni registre un cupo. No se demuestra una reserva indebida contra un sistema de reservas —no hay tal sistema en el código—; sí existe un riesgo potencial de que el visitante interprete una fecha como disponible cuando la regla solo es simulada o no cubre esa fecha.

**Implementación recomendada cuando exista backend.** Mantener el calendario público como lectura; exigir autenticación y autorización de rol para cambios administrativos; y hacer que una operación de servidor valide la fecha, la capacidad y el estado vigente de forma atómica antes de confirmar. El servidor debe validar también los campos y recalcular cualquier importe, sin confiar en el valor estimado enviado por el navegador. Registrar los cambios de agenda y las confirmaciones con auditoría.

## Duda técnica y respuesta

**Pregunta:** ¿Qué impide que un visitante cambie la fecha o manipule el estado de disponibilidad del navegador y obtenga una confirmación de cupo que el taller no autorizó?

**Respuesta:** En el código no hay control que lo impida en un servidor: la fecha se valida con `checkDateAvailability`, que usa datos locales, y `handleFinish` solo cambia el estado de presentación. Además, fechas ajenas a septiembre de 2026 se consideran disponibles con el mensaje de que quedan sujetas a confirmación por WhatsApp. El texto generado es una solicitud para conversar, no una confirmación de reserva. Por ello, es un **riesgo potencial de integridad y de expectativa del usuario**, no evidencia de que se haya accedido a datos de terceros ni de que exista una reserva que pueda vulnerarse.

Como riesgo de privacidad asociado al mismo flujo, el enlace `wa.me` incorpora en su parámetro `text` el nombre, el teléfono si fue proporcionado y las notas libres, cuyo ejemplo menciona alergias. El código no demuestra una divulgación pública ni persistencia en la aplicación; sí entrega esos datos a un servicio externo mediante un enlace y puede dejarlos en el historial del navegador. Se recomienda minimizar el contenido prellenado, no incluir datos de salud o detalles innecesarios en la URL, informar al usuario del destino externo y establecer tratamiento y retención apropiados antes de introducir almacenamiento propio. Referencias: [`CotizadorWizard.jsx`](../src/components/CotizadorWizard.jsx#L71), [`CotizadorWizard.jsx`](../src/components/CotizadorWizard.jsx#L463) y [`CotizadorWizard.jsx`](../src/components/CotizadorWizard.jsx#L549).

**Recomendación principal:** implementar la verificación/confirmación de cupos en un backend con autorización administrativa, validación de servidor y confirmación explícita de que la solicitud fue recibida; mantener el enlace a WhatsApp como canal externo opcional, no como prueba de persistencia o reserva.

## Conclusión

La aplicación implementa una experiencia de cotización de solo frontend, no un sistema transaccional de pedidos. El formulario mantiene datos temporalmente, presenta una agenda simulada y prepara una comunicación externa; no hay autenticación, roles, persistencia ni operaciones CRUD reales. Antes de tratar las solicitudes o la disponibilidad como datos operativos, se requiere un backend que aplique autorización y validación de integridad, además de minimizar y proteger los datos personales que se envían a terceros.

## Alcance y referencias

El análisis se limita al código disponible en el workspace. El manifiesto declara React/Vite y no incluye cliente de base de datos o HTTP; el README también indica que no se usa React Router ni Axios. Las búsquedas de `fetch`, `axios`, `localStorage`, `sessionStorage` y mecanismos de autenticación/roles no encontraron implementaciones en `src`.

- [`package.json`](../package.json#L1)
- [`README.md`](../README.md#L1)
- [`App.jsx`](../src/App.jsx#L20): estado de navegación y preselecciones locales.
- [`CotizadorWizard.jsx`](../src/components/CotizadorWizard.jsx#L7): estado temporal del formulario y datos de contacto.
- [`Footer.jsx`](../src/components/Footer.jsx#L8): suscripción simulada solo con estado React.