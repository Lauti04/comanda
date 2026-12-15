# Comanda: plan de desarrollo

App de autopedido para cualquier local de comida (hamburguesería, kebab, pizzería, cafetería, bar): el cliente pide desde el celular (QR de la mesa) o desde un tótem, y el pedido llega al instante a una pantalla de cocina. El mismo código se adapta a celular, tablet, tótem vertical y PC.

> Este es el plan con el que empezó el proyecto. Algunos detalles cambiaron al construirlo: el [README](../README.md) describe el resultado.

> Proyecto de portfolio, escrito desde cero. Sin pagos, sin integraciones externas y sin datos personales de clientes.

---

## 1. Qué hace la app

Hay cinco pantallas, cada una pensada para un dispositivo y un rol:

| Pantalla                | Ruta             | Quién la usa             | Dispositivo típico      |
| ----------------------- | ---------------- | ------------------------ | ----------------------- |
| **Carta y pedido (QR)** | `/t/:codigoMesa` | Cliente en la mesa       | Celular                 |
| **Tótem**               | `/kiosk`         | Cliente en el local      | Tótem vertical o tablet |
| **Seguimiento**         | `/order/:id`     | Cliente después de pedir | Celular                 |
| **Cocina (KDS)**        | `/kitchen`       | Cocineros                | Tablet horizontal o PC  |
| **Pantalla de retiro**  | `/board`         | Clientes esperando       | TV o monitor            |
| **Administración**      | `/admin`         | Dueño o encargado        | PC o tablet             |

Además, `/` es una portada de demo con enlaces a cada pantalla, para que quien vea el portfolio pruebe todo en un minuto.

### Recorrido de un pedido

```
Cliente (QR o tótem)                 Servidor                      Cocina / Retiro
────────────────────                 ────────                      ───────────────
Elige productos y opciones
Envía el pedido  ───────────────►  Valida con Zod
                                   Recalcula el precio
                                   Asigna número del día (#042)
                                   Guarda en Mongo  ──── evento ──►  Aparece en cocina (con sonido)
Ve "#042 recibido"  ◄──────────────────────────────────────────────  Cocina toca "Preparar"
Ve "#042 en preparación"  ◄────────────────────────────────────────  Cocina toca "Listo"
Ve "#042 listo" + QR de reseña  ◄──────────────────────────────────  Aparece en la pantalla de retiro
                                                                     Cocina toca "Entregado"
```

Estados: `received → preparing → ready → completed`, y `cancelled` desde cualquier estado activo.

### Lo que hace que sirva para cualquier local

- **Productos con opciones (modificadores).** Grupos como "Tamaño" (elegir 1), "Salsas" (hasta 2), "Extras" (+0,80 € c/u), "Quitar ingredientes" o "Hacerlo menú" (+2,50 €). Con esto se arman kebabs, hamburguesas, pizzas, cafés o combos sin escribir código nuevo.
- **Comer aquí / para llevar.** El tótem lo pregunta al empezar, como en las cadenas de comida rápida. Cada pedido recibe un **número de retiro diario** (#001, #002…).
- **Mesas con QR.** El admin crea mesas y descarga una hoja con los QR listos para imprimir.
- **Marca configurable.** Nombre del local, logo, color principal, moneda e idiomas se configuran desde el admin, sin tocar código.
- **Alérgenos.** Los 14 alérgenos de declaración obligatoria en la UE, con ícono, más etiquetas como "vegano" o "picante".
- **Agotado en un toque.** El encargado marca un producto como no disponible y desaparece de la venta al momento.
- **Dos roles.** `admin` (todo) y `kitchen` (solo la pantalla de cocina).

---

## 2. Decisiones técnicas

Cada decisión va con su porqué. Al final van al README como "Decisiones técnicas".

| Tema                  | Decisión                                                                                                                                                                                | Por qué                                                                                                                                                                                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repo                  | **Monorepo con npm workspaces**: `apps/web`, `apps/api`, `packages/shared`                                                                                                              | Los schemas de Zod y el cálculo de precio se escriben una sola vez y los usan front y back.                                                                                                                                                                                                                                                      |
| Front                 | **React 19 + Vite + TypeScript + Tailwind v4 + React Router**                                                                                                                           | Vite es el estándar actual y tiene plugin de PWA. Tailwind v4 trae container queries, clave para un diseño que se adapte al espacio real del componente.                                                                                                                                                                                         |
| Datos en el front     | **React Query** para el servidor, **Zustand** para el carrito (persistido en `sessionStorage`)                                                                                          | El carrito es estado local, no del servidor. `sessionStorage` lo mantiene si se recarga la página, pero no queda guardado para siempre.                                                                                                                                                                                                          |
| Formularios del admin | **react-hook-form + zodResolver**                                                                                                                                                       | Valida con los mismos schemas compartidos.                                                                                                                                                                                                                                                                                                       |
| Back                  | **Node 22 + Express 5 + Mongoose 8**                                                                                                                                                    | Express es lo más reconocible y la versión 5 maneja bien los errores async.                                                                                                                                                                                                                                                                      |
| Validación            | **Zod en `packages/shared`**, con un middleware `validate(schema)` en la API                                                                                                            | El front valida para dar feedback rápido y el back vuelve a validar porque es la fuente de verdad.                                                                                                                                                                                                                                               |
| Precios               | **Céntimos enteros**, y el **servidor recalcula el total** con una función pura compartida (`calculateOrderTotal`)                                                                      | Se evitan los errores de redondeo con decimales y que alguien mande un precio falso desde el navegador.                                                                                                                                                                                                                                          |
| Historial             | Cada línea del pedido **guarda una copia** del nombre, el precio y las opciones elegidas                                                                                                | Si mañana cambia el precio, los pedidos viejos siguen mostrando lo que se cobró.                                                                                                                                                                                                                                                                 |
| Opciones              | **Embebidas dentro del producto**, no en otra colección                                                                                                                                 | Es más simple de leer y editar; una cafetería o un kebab no necesita reutilizar grupos entre productos. Queda anotado como posible mejora.                                                                                                                                                                                                       |
| Número de retiro      | Contador diario en Mongo con `$inc` atómico (`counters` con id `orders-2026-12-10`)                                                                                                     | Dos pedidos simultáneos nunca reciben el mismo número.                                                                                                                                                                                                                                                                                           |
| Tiempo real           | **Server-Sent Events (SSE)**: un canal para el personal (pedidos completos) y otro público (solo número y estado)                                                                       | La cocina tiene que ver los pedidos al instante. SSE es más simple que WebSockets porque el flujo va de servidor a cliente, funciona con HTTP normal y se reconecta solo. Al recibir un evento, React Query refresca los datos. Límite: con una sola instancia del servidor alcanza; para escalar haría falta Redis pub/sub (queda documentado). |
| Seguimiento sin login | El pedido devuelve un `trackingToken` aleatorio y el cliente lo usa para ver su estado                                                                                                  | Nadie puede espiar pedidos ajenos cambiando el id, y no hace falta pedir nombre ni email.                                                                                                                                                                                                                                                        |
| Auth                  | **JWT en cookie httpOnly + SameSite**, contraseñas con **bcryptjs**, rate limit en login                                                                                                | El JavaScript de la página no puede leer el token, lo que lo protege si hay XSS. `bcryptjs` evita compilar dependencias nativas dentro de Docker.                                                                                                                                                                                                |
| Seguridad básica      | `helmet`, rate limit también al crear pedidos, CORS solo en desarrollo (en producción todo sale del mismo dominio por nginx)                                                            | Es lo mínimo razonable para algo expuesto en internet.                                                                                                                                                                                                                                                                                           |
| Datos personales      | **Ninguno.** No hay campo de nombre, teléfono ni nota libre en el pedido; "sin cebolla" se resuelve con el grupo "Quitar ingredientes"                                                  | Cumple el requisito, y además la cocina recibe instrucciones uniformes.                                                                                                                                                                                                                                                                          |
| Idiomas               | Textos de la interfaz con **i18next** (es/en); contenido de la carta como `{ es, en }` en la base; monedas y precios con `Intl.NumberFormat`                                            | Agregar un idioma más es sumar un JSON y un campo, sin tocar la lógica.                                                                                                                                                                                                                                                                          |
| Imágenes              | Campo `imageUrl`; el seed usa **ilustraciones SVG propias** guardadas en el repo                                                                                                        | No se depende de servicios externos ni hay problemas de licencias. Subir archivos queda como mejora futura.                                                                                                                                                                                                                                      |
| PWA                   | **vite-plugin-pwa**: instalable, con la carta en caché                                                                                                                                  | En el tótem se instala como app y no muestra la barra del navegador. Para pedir sí hace falta conexión (se avisa si no hay).                                                                                                                                                                                                                     |
| Tests                 | **Vitest** en todo; **Supertest + mongodb-memory-server** para la API; **Testing Library** para carrito y opciones; **Playwright** para un recorrido completo y las capturas del README | Los tests de API corren sin Mongo instalado. Playwright prueba el flujo real y genera las capturas en 4 tamaños de pantalla.                                                                                                                                                                                                                     |
| Calidad               | ESLint + Prettier, `tsc --noEmit`, **GitHub Actions** (lint, typecheck y tests en cada push)                                                                                            | El badge verde en el README suma en un portfolio.                                                                                                                                                                                                                                                                                                |
| Docker                | Dockerfiles multi-stage; `docker compose up` levanta **mongo + api + web (nginx)**; nginx sirve el build y hace de proxy de `/api` (con el buffering desactivado para SSE)              | Un solo comando y la demo anda. La API carga el seed si la base está vacía.                                                                                                                                                                                                                                                                      |
| Commits               | **Conventional Commits** (`feat(api): …`, `test(shared): …`), commits chicos                                                                                                            | Historial legible para quien revise el repo.                                                                                                                                                                                                                                                                                                     |

---

## 3. Diseño responsive

Se diseña mobile-first. El layout cambia según el espacio disponible, no según el "tipo de dispositivo":

| Tamaño de referencia         | Carta                                                                                      | Carrito                                                                    | Notas                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Celular** 375×812          | Categorías en barra horizontal fija arriba, productos en 1 columna                         | Barra fija abajo ("Ver pedido · 3 · 12,50 €") que abre una hoja deslizable | Zona del pulgar abajo, con `safe-area` para el notch.                                                   |
| **Tablet** 768×1024          | 2–3 columnas                                                                               | Panel lateral cuando entra a lo ancho, si no barra abajo                   |                                                                                                         |
| **Tótem vertical** 1080×1920 | Categorías en columna a la izquierda con íconos grandes, 3 columnas de productos           | Resumen fijo abajo con botón gigante "Pagar en caja / Enviar pedido"       | Botones de al menos 64 px, texto más grande, sin hover; se escala con una variable CSS `--kiosk-scale`. |
| **PC** 1440×900              | Categorías a la izquierda, 3–4 columnas                                                    | Panel lateral fijo                                                         |                                                                                                         |
| **Cocina** (horizontal)      | Tickets en columnas por estado, con tiempo transcurrido que se pone rojo pasados X minutos | —                                                                          | Se usa desde lejos y con las manos ocupadas: letra grande y botones enormes.                            |

Accesibilidad básica: contraste AA, foco visible, navegación con teclado en el admin y `prefers-reduced-motion`.

---

## 4. Estructura de carpetas

```
comanda/
├─ apps/
│  ├─ web/
│  │  ├─ public/images/          ilustraciones SVG del seed
│  │  └─ src/
│  │     ├─ app/                 router, providers, layouts
│  │     ├─ features/
│  │     │  ├─ menu/             carta, detalle de producto, selector de opciones
│  │     │  ├─ cart/             store de Zustand y componentes del carrito
│  │     │  ├─ checkout/         confirmación y seguimiento
│  │     │  ├─ kiosk/            pantalla de inicio, inactividad, pantalla completa
│  │     │  ├─ kitchen/          KDS
│  │     │  ├─ board/            pantalla de retiro
│  │     │  └─ admin/            pedidos, carta, mesas, ajustes
│  │     ├─ components/ui/       botones, hoja deslizable, modal, badge…
│  │     ├─ lib/                 cliente API, SSE, formato de precios
│  │     └─ i18n/                es.json, en.json
│  └─ api/
│     └─ src/
│        ├─ config/              env validado con Zod
│        ├─ models/
│        ├─ routes/              public, auth, staff, admin
│        ├─ services/            orders, events (bus SSE), counters
│        ├─ middleware/          validate, auth, errorHandler
│        ├─ seed/
│        └─ __tests__/
├─ packages/
│  └─ shared/
│     └─ src/                    schemas Zod, tipos, calculateOrderTotal, constantes (alérgenos, estados)
├─ e2e/                          Playwright: recorrido completo y capturas
├─ docs/                         PLAN.md, capturas
├─ .github/workflows/ci.yml
├─ docker-compose.yml
└─ README.md
```

---

## 5. Modelos de datos (Mongo)

```ts
Settings (documento único)
  venueName, logoUrl, primaryColor, currency ("EUR"), defaultLocale ("es"), locales (["es","en"])
  acceptingOrders: boolean                 // cerrar el local con un switch
  serviceTypes: ["dine_in","takeaway"]
  reviewUrl: string                        // QR de la pantalla final
  kiosk: { idleSeconds: 60, warningSeconds: 15 }
  kitchen: { lateAfterMinutes: 10 }

User         email, passwordHash, role: "admin" | "kitchen"

Category     name {es,en}, icon, sortOrder, active

Product      categoryId, name {es,en}, description {es,en}, priceCents, imageUrl,
             allergens: Allergen[], tags: ("vegan"|"vegetarian"|"spicy"|"new")[],
             available, sortOrder,
             optionGroups: [{
               _id, name {es,en}, minSelect, maxSelect,
               options: [{ _id, name {es,en}, priceDeltaCents, available }]
             }]

Table        number, code (aleatorio, para el QR), active

Order        number (#042, diario), businessDate ("2026-12-10"),
             channel: "qr" | "kiosk", serviceType: "dine_in" | "takeaway", tableNumber?,
             items: [{ productId, name {es,en}, unitPriceCents, quantity,
                       selections: [{ groupName {es,en}, optionName {es,en}, priceDeltaCents }],
                       lineTotalCents }],
             totalCents, status, statusHistory: [{ status, at }],
             trackingToken, createdAt

Counter      _id ("orders-2026-12-10"), seq
```

Índices: `Order { status, createdAt }` para la cocina, `Order { businessDate, number }` único, `Table.code` único y `User.email` único.

---

## 6. API

| Método y ruta                                          | Acceso                   | Para qué                                              |
| ------------------------------------------------------ | ------------------------ | ----------------------------------------------------- |
| `GET /api/public/settings`                             | público                  | Marca, idiomas, moneda, configuración del tótem       |
| `GET /api/public/menu`                                 | público                  | Categorías activas con productos disponibles          |
| `GET /api/public/tables/:code`                         | público                  | Valida el QR y devuelve el número de mesa             |
| `POST /api/orders`                                     | público (con rate limit) | Crear pedido: valida, recalcula precio, asigna número |
| `GET /api/orders/:id?token=`                           | público con token        | Seguimiento                                           |
| `GET /api/public/board`                                | público                  | Números en preparación y listos                       |
| `GET /api/events/public`                               | público (SSE)            | Cambios de estado (solo número y estado)              |
| `POST /api/auth/login` · `POST /logout` · `GET /me`    | —                        | Sesión                                                |
| `GET /api/staff/orders?status=`                        | kitchen, admin           | Pedidos activos                                       |
| `PATCH /api/staff/orders/:id/status`                   | kitchen, admin           | Avanzar o cancelar (solo transiciones válidas)        |
| `GET /api/events/staff`                                | kitchen, admin (SSE)     | Pedido nuevo o actualizado                            |
| `CRUD /api/admin/categories` · `/products` · `/tables` | admin                    | Gestión de la carta y las mesas                       |
| `PATCH /api/admin/products/:id/availability`           | admin                    | Agotado en un toque                                   |
| `GET/PUT /api/admin/settings`                          | admin                    | Ajustes del local                                     |
| `GET /api/admin/orders`                                | admin                    | Historial con filtros por fecha y estado              |
| `GET /api/admin/stats/today`                           | admin                    | Pedidos, facturación y ticket medio del día           |

Los errores siempre tienen la misma forma: `{ error: { code, message, details? } }`.

---

## 7. Seed de la demo

Un local de ejemplo, **"Comanda Burger & Kebab"**, con:

- 6 categorías (Hamburguesas, Kebabs y wraps, Pizzas, Para picar, Bebidas, Postres) y unos 22 productos en español e inglés, con alérgenos.
- Grupos de opciones reales: tamaño, carne (pollo/ternera/mixto/falafel), salsas, extras, quitar ingredientes y "Hacerlo menú".
- 12 mesas con QR.
- Usuarios `admin@comanda.demo` y `cocina@comanda.demo`. Las contraseñas de demo van en `.env.example`, nunca hardcodeadas en el código.
- Algunos pedidos de ejemplo en distintos estados, para que la cocina y el admin no arranquen vacíos.

---

## 8. Orden de trabajo

Cada paso termina con commits chicos, tests en verde y una lista corta de **qué probar**.

| #   | Paso                                                                                                                               | Resultado que podés probar                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | **Base del repo**: workspaces, TS, ESLint/Prettier, Vitest, Mongo en `docker compose`, CI                                          | `npm run lint`, `npm test` y `docker compose up mongo` andan     |
| 2   | **shared**: schemas Zod, alérgenos, estados, `calculateOrderTotal` y sus reglas de opciones, con tests                             | Tests de validación y de precio en verde                         |
| 3   | **API base**: config, modelos, manejo de errores, seed, endpoints públicos de settings, menú y mesa, con tests                     | `curl localhost:4000/api/public/menu` devuelve la carta          |
| 4   | **API pedidos**: crear, número diario, seguimiento, transiciones de estado, bus SSE, con tests                                     | Crear un pedido con `curl` y ver el evento en otra terminal      |
| 5   | **Web base**: router, providers, tema por settings, i18n, layouts responsive, componentes UI, portada de demo                      | La portada se ve bien en los 4 tamaños y cambia el idioma        |
| 6   | **Carta y carrito (QR)**: categorías, productos, detalle con opciones y validación, carrito                                        | Abrir `/t/<código>` en el celular y armar un kebab con opciones  |
| 7   | **Enviar y seguir**: confirmación, número, seguimiento en vivo                                                                     | Enviar el pedido y ver cómo cambia el estado                     |
| 8   | **Auth y cocina**: login, roles, KDS con SSE, sonido y tiempos                                                                     | Pedido desde el celular → aparece en `/kitchen` al instante      |
| 9   | **Pantalla de retiro**: columnas "En preparación" y "Listo"                                                                        | Marcar "Listo" en cocina y verlo en `/board`                     |
| 10  | **Tótem**: pantalla de inicio, comer aquí / para llevar, pantalla completa, inactividad con aviso, pantalla final con QR de reseña | Dejarlo quieto y ver que vuelve al inicio solo                   |
| 11  | **Admin**: resumen del día, historial de pedidos, editor de carta (con opciones y agotado), mesas con hoja de QR, ajustes de marca | Cambiar el color y el nombre y verlo en toda la app              |
| 12  | **PWA y pulido**: instalable, caché de la carta, aviso sin conexión, revisión de accesibilidad                                     | Instalar la app en el celular o la tablet                        |
| 13  | **E2E y capturas**: Playwright con el recorrido completo y capturas en 4 tamaños                                                   | `npm run e2e` en verde y capturas en `docs/`                     |
| 14  | **Docker de producción y README**: imágenes multi-stage, nginx, README con capturas, instrucciones y decisiones                    | `docker compose up --build` en una máquina limpia y la demo anda |

**Después, opcional:** publicar la demo en Render, como las demos de DAW (necesita una base Mongo gratuita, por ejemplo Atlas, y crear la cuenta la tenés que hacer vos), y subir el repo a GitHub (`gh` no está instalado; se puede instalar con Homebrew o crear el repo desde la web).

---

## 9. Fuera de alcance (y cómo se agregaría)

| Fuera de alcance               | Cómo encajaría                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------- |
| Pagos                          | Estado `awaiting_payment` antes de `received` y un proveedor de pagos en el paso de confirmar |
| Varios locales                 | Campo `venueId` en todos los modelos y subdominio o ruta por local                            |
| Impresora de tickets en cocina | Un servicio que escuche el mismo canal SSE del personal                                       |
| Subir imágenes                 | Endpoint con `multer` y almacenamiento S3-compatible                                          |
| Varias instancias de la API    | Redis pub/sub para el bus de eventos                                                          |
