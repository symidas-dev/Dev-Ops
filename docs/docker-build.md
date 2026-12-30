# Docker Build & Observability Guide

## Multi-stage Dockerfile Structure
1. **`deps` stage (`node:22-slim`):** Copies `package.json` and `package-lock.json` and runs `npm ci --omit=dev` for reproducible, cached production dependencies.
2. **`final` stage (`node:22-slim`):** Copies `node_modules` and `src/`, runs as non-root user `node`, exposes port `3000`, includes `HEALTHCHECK` on `/health`, and uses exec-form `ENTRYPOINT ["node", "src/server.js"]`.

## Commands
```bash
# Build image
docker build --build-arg APP_VERSION=0.1.0 -t hospital-management:0.1.0 .

# Run full prototype stack (App + Prometheus + Grafana)
docker compose up -d
```
