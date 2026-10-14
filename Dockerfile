# Build stage: install everything, build the console, the gateway bundle and the eval CLI
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY contracts/package.json contracts/
COPY gateway/package.json gateway/
COPY evals/package.json evals/
COPY demo/package.json demo/
COPY console/package.json console/
COPY e2e/package.json e2e/
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

# Runtime stage: the bundled gateway serves the API and the built console
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    DATABASE_PATH=/data/gateway.sqlite \
    GATEWAY_CONFIG=/app/gateway/config/gateway.json \
    CONSOLE_DIST=/app/console/dist \
    UPSTREAM_MODE=simulator
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/gateway/dist ./gateway/dist
COPY --from=build /app/gateway/config ./gateway/config
COPY --from=build /app/console/dist ./console/dist
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:8787/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "gateway/dist/server.mjs"]
