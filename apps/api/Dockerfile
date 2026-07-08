# Backend (NestJS) production image.
# Build context MUST be the repo root so the pnpm workspace + shared-types
# package resolve. On Railway set: Dockerfile Path = apps/api/Dockerfile.
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app

# Install deps using only the workspace manifests first (better layer caching).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY apps/api/package.json apps/api/package.json
RUN pnpm install --frozen-lockfile

# Copy sources and build.
COPY packages/shared-types packages/shared-types
COPY apps/api apps/api
RUN pnpm --filter api exec prisma generate
RUN pnpm --filter api build

# ---- runtime ----
FROM node:22-alpine AS runtime
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/apps/api ./apps/api

# Apply DB migrations, then start the server. Railway injects PORT.
CMD ["sh", "-c", "pnpm --filter api exec prisma migrate deploy && node apps/api/dist/src/main.js"]
