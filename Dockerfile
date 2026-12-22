# syntax=docker/dockerfile:1.10
ARG NODE_VERSION=26.13.1-alpine3.24
ARG NGINX_VERSION=1.29.8-alpine

FROM node:${NODE_VERSION} AS deps
# Keep in step with "packageManager" in package.json.
ARG PNPM_VERSION=12.23.0
WORKDIR /app
RUN npm install --global pnpm@${PNPM_VERSION} && npm cache clean --force
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
    pnpm install --frozen-lockfile --store-dir /pnpm-store

FROM deps AS build
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY scripts ./scripts
COPY public ./public
COPY src ./src
RUN pnpm run build

# The application is a set of static files: the runtime has no Node.js or npm dependencies.
FROM nginxinc/nginx-unprivileged:${NGINX_VERSION} AS runtime
COPY --chown=root:root --chmod=444 <<'EOF' /etc/nginx/conf.d/default.conf
server {
  listen 8080;
  root /usr/share/nginx/html;
  charset utf-8;
  gzip on;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml;

  # File names contain a hash of the contents, so they can be cached for good.
  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }
  location /content/ {
    try_files $uri =404;
  }
  # Every other address is a route of the single-page application.
  location / {
    add_header Cache-Control "no-cache";
    try_files $uri /index.html;
  }
}
EOF
COPY --from=build --chown=root:root --chmod=755 /app/dist /usr/share/nginx/html

USER 101:101
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
