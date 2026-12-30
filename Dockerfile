# syntax=docker/dockerfile:1

############ Stage 1: dependencies ############
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

############ Stage 2: runtime ############
FROM node:22-slim AS final
ARG APP_VERSION=0.1.0

LABEL org.opencontainers.image.source="https://github.com/symidas-dev/Dev-Ops" \
      org.opencontainers.image.description="Hospital Management Web Application (Applied DevOps)" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/hospital.db

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

RUN mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["node", "src/server.js"]
