# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY server/package.json server/package.json
COPY client/package.json client/package.json

RUN npm ci -w @releaseproof/contracts -w @releaseproof/server --include-workspace-root

COPY tsconfig.base.json ./
COPY packages/contracts/ packages/contracts/
COPY server/ server/

RUN npm run build --workspace @releaseproof/contracts \
 && npm run build --workspace @releaseproof/server

FROM node:24-bookworm-slim AS prod-deps
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/package.json
COPY server/package.json server/package.json
COPY client/package.json client/package.json

RUN npm ci --omit=dev -w @releaseproof/contracts -w @releaseproof/server --include-workspace-root \
 && npm cache clean --force

FROM node:24-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node packages/contracts/package.json ./packages/contracts/package.json
COPY --chown=node:node --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --chown=node:node server/package.json ./server/package.json
COPY --chown=node:node --from=builder /app/server/dist ./server/dist

USER node

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:5000/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "--enable-source-maps", "server/dist/server.js"]
