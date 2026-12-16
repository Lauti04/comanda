# Un solo Dockerfile con tres imágenes finales, que comparten instalación y compilación:
# - `api` (Node) y `web` (nginx): las que usa Docker Compose.
# - `app`: todo en un contenedor, para servicios de hosting como Render. Va última porque es la
#   que se construye si no se indica ninguna.

FROM node:22-alpine AS build
WORKDIR /app
# mongodb-memory-server es solo para los tests: no hace falta bajar su binario acá.
ENV MONGOMS_DISABLE_POSTINSTALL=1
# Primero solo los package.json: mientras no cambien, Docker reutiliza la instalación.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY tsconfig.base.json ./
COPY packages packages
COPY apps apps
RUN npm run build

FROM node:22-alpine AS api
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev -w @comanda/api -w @comanda/shared && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
WORKDIR /app/apps/api
EXPOSE 4000
CMD ["node", "--enable-source-maps", "dist/server.js"]

# Variante de nginx que corre sin permisos de root y escucha en el 8080.
FROM nginxinc/nginx-unprivileged:stable-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080

FROM api AS app
COPY --from=build /app/apps/web/dist /app/web
ENV WEB_DIST=/app/web
