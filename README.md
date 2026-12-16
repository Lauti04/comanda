# Comanda

[![CI](https://github.com/Lauti04/comanda/actions/workflows/ci.yml/badge.svg)](https://github.com/Lauti04/comanda/actions/workflows/ci.yml)

Carta digital y autopedido para cualquier local de comida: hamburguesería, kebab, pizzería, cafetería o bar. El cliente pide desde el celular (QR de la mesa) o desde un tótem, y el pedido aparece al instante en la pantalla de la cocina.

Proyecto de portfolio, escrito desde cero. No tiene pagos ni integraciones externas, y **no guarda datos personales de clientes**.

<p align="center">
  <img src="docs/screenshots/mobile-menu.png" width="200" alt="Carta en el celular" />
  <img src="docs/screenshots/mobile-product.png" width="200" alt="Producto con sus opciones" />
  <img src="docs/screenshots/mobile-order.png" width="200" alt="Seguimiento del pedido en vivo" />
</p>

## Probarla

**Demo en línea: <https://comanda-1qvn.onrender.com>**. Se entra a la cocina y al panel con un botón, sin contraseña. Si hace rato que nadie la usa, tarda alrededor de un minuto en abrir.

Para levantarla en tu máquina solo hace falta Docker:

```bash
docker compose up --build
```

Abrí <http://localhost:8080>. La portada enlaza a todas las pantallas y la base arranca con una carta, mesas y pedidos de ejemplo.

| Pantalla           | Ruta              | Acceso                                     |
| ------------------ | ----------------- | ------------------------------------------ |
| Carta de una mesa  | `/t/demo-mesa-01` | libre                                      |
| Tótem              | `/kiosk`          | libre                                      |
| Pantalla de retiro | `/board`          | libre                                      |
| Cocina             | `/kitchen`        | `cocina@comanda.demo` / `demo-cocina-1234` |
| Administración     | `/admin`          | `admin@comanda.demo` / `demo-admin-1234`   |

**Para ver lo mejor:** abrí la cocina en una ventana y la carta en otra. Hacé un pedido, avanzalo desde la cocina y mirá cómo cambia el seguimiento del cliente sin recargar.

## Qué hace

- **Productos con opciones**: tamaños, extras, salsas o "sin cebolla", con mínimos, máximos y precio propio. Con eso se arma la carta de casi cualquier local sin tocar código.
- **Tótem**: pregunta si es para comer ahí o para llevar, tiene botones grandes y vuelve solo al inicio si nadie lo usa.
- **Cocina en vivo**: pedidos por estado, aviso sonoro y marca de demorados.
- **Pantalla de retiro** para una TV, con los números en preparación y listos.
- **Panel de administración**: ventas del día, editor de la carta, "agotado" con un toque, fotos, mesas con sus QR para imprimir, usuarios del personal, y marca, moneda e idioma del local.
- **Responsive**: celular, tablet, tótem vertical, PC y TV.
- **Español e inglés**, tanto la interfaz como la carta.
- **Instalable (PWA)**: la carta se puede ver sin conexión. Para pedir hace falta internet, y la app lo avisa.

### Tótem y tablet

<p align="center">
  <img src="docs/screenshots/kiosk-welcome.png" width="230" alt="Inicio del tótem" />
  <img src="docs/screenshots/kiosk-menu.png" width="230" alt="Carta en el tótem" />
  <img src="docs/screenshots/tablet-menu.png" width="284" alt="Carta en una tablet" />
</p>

### Cocina y pantalla de retiro

![Pantalla de cocina](docs/screenshots/kitchen.png)
![Pantalla de retiro](docs/screenshots/board.png)

### Administración

![Pedidos y resumen del día](docs/screenshots/admin-orders.png)
![Editor de la carta](docs/screenshots/admin-menu.png)
![Mesas con sus QR](docs/screenshots/admin-tables.png)

## Tecnologías

| Parte      | Con qué                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Web        | React 19, TypeScript, Vite, Tailwind CSS 4, React Query, React Router, Zustand, React Hook Form |
| API        | Node.js 22, Express 5, Mongoose 9, MongoDB 8                                                    |
| Compartido | Zod: los mismos schemas y reglas de precio en la web y en la API                                |
| Idiomas    | i18next                                                                                         |
| Tests      | Vitest, Testing Library, Supertest con MongoDB en memoria, Playwright y axe                     |
| Entrega    | Docker multi-stage, nginx, GitHub Actions                                                       |

```
apps/web          la interfaz, una carpeta por funcionalidad
apps/api          rutas, servicios, modelos y datos de ejemplo
packages/shared   schemas Zod, tipos, cálculo de precios y transiciones de estado
e2e               recorridos completos, accesibilidad y capturas
```

## Decisiones técnicas

**El precio lo calcula el servidor.** El navegador manda qué se pidió, nunca cuánto cuesta. La API recalcula con la misma función que usa la web para mostrar el total, en `packages/shared`. Los importes son céntimos enteros, para evitar los errores de redondeo de los decimales.

**El pedido guarda una copia de lo que se vendió.** Nombre, opciones y precio quedan en cada línea. Si mañana cambia la carta, los pedidos viejos no cambian.

**Server-Sent Events en lugar de WebSockets.** Los datos en vivo van solo del servidor al cliente. SSE usa HTTP común y se reconecta solo. Hay dos canales: uno para el personal, con el pedido completo, y otro público que solo lleva número, identificador y estado.

**Un doble toque no genera dos pedidos.** Cada envío lleva una clave de idempotencia. Si la red falla y se reintenta, la API devuelve el pedido que ya existía.

**Sin datos personales.** No hay campos de nombre, teléfono ni notas libres. El cliente sigue su pedido con un código aleatorio que recibe al hacerlo, así nadie ve pedidos ajenos cambiando el número en la dirección.

**Sesión del personal en una cookie `httpOnly`.** El JavaScript de la página no puede leerla. El login y la creación de pedidos tienen límite de intentos, y cada ruta de la API revisa el rol. Al borrar a alguien o cambiarle la contraseña, sus sesiones dejan de servir en el momento, no cuando vencen.

**Las fotos se achican antes de subirlas.** El navegador las pasa a WebP de hasta 1200 píxeles, y de paso se pierde la ubicación que guardan los celulares. La API mira los primeros bytes para confirmar que es una imagen. Se guardan en MongoDB porque son pocas y livianas, y así no hace falta un disco aparte.

**Los QR llevan un código aleatorio**, no el número de mesa: no se puede adivinar el de otra. Si uno se filtra, el panel lo cambia. Las mesas de la demo son la excepción: usan códigos fijos (`demo-mesa-01`) para poder enlazarlas desde acá.

**Sin conexión, un pedido falla en el momento.** React Query deja los envíos en espera hasta que vuelve la red, pero un pedido no puede llegar a la cocina media hora después. El carrito se conserva y el cliente decide si reintenta.

**Cada dispositivo baja lo que usa.** Las pantallas del personal se cargan aparte: quien escanea el QR no descarga el panel.

**El color del local no rompe la lectura.** El dueño elige cualquier color, y la app ajusta el texto para mantener el contraste mínimo de accesibilidad (AA).

## Desarrollo

Requisitos: Node 22 y Docker (solo para la base de datos).

```bash
npm install
docker compose up -d mongo
npm run dev
```

La web queda en <http://localhost:5173> y la API en el puerto 4000. No hace falta configurar nada; las opciones están en [.env.example](.env.example).

| Comando                        | Para qué                                                 |
| ------------------------------ | -------------------------------------------------------- |
| `npm run check`                | Lint, formato, tipos y tests                             |
| `npm run e2e`                  | Recorridos completos y accesibilidad (usa Google Chrome) |
| `npm run screenshots`          | Regenera las capturas de este README                     |
| `npm run seed -w @comanda/api` | Borra los datos locales y vuelve a cargar la demo        |

Los tests no necesitan Docker ni tocan la base de desarrollo: usan un MongoDB en memoria.

## Publicar la demo

[docs/DEPLOY.md](docs/DEPLOY.md) explica cómo publicarla en Render con MongoDB Atlas. Usa un modo demo: se entra con un botón, los datos se restablecen cada hora y no se pueden subir fotos ni enlaces externos.

## Usarla en un local de verdad

- Definí `JWT_SECRET`, `DEMO_ADMIN_PASSWORD` y `DEMO_KITCHEN_PASSWORD` en un archivo `.env`. Las contraseñas de la demo son públicas, y solo se aplican al cargar una base vacía. Después, creá tu usuario en **Personal** y borrá los de la demo.
- Ponela detrás de HTTPS y usá `COOKIE_SECURE=true`. Además, los navegadores solo permiten instalar la app con HTTPS o en `localhost`.

## Límites conocidos

- **Una sola instancia de la API.** Los eventos en vivo se reparten en memoria. Para tener varias haría falta un intermediario, como Redis.
- **Un solo local** por instalación.
- **Sin recuperación de contraseña por email**, porque no hay integraciones externas. Una persona con rol de administración puede poner una nueva desde el panel.
