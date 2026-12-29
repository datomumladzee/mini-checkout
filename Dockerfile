FROM node:24.24.0-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# All packages, plus the generated Prisma client (`npm ci` runs postinstall).
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# The cache mount speeds up the next build and stays out of the image.
RUN --mount=type=cache,target=/root/.npm npm ci

# One-time job for Compose: updates the database, adds products, and exits.
# It is a separate image because the app does not need the Prisma CLI.
FROM deps AS migrate
COPY tsconfig.json ./
COPY src/server/db.ts ./src/server/db.ts
# No "new version" banner in the logs: this project stays on Prisma 7.
ENV CHECKPOINT_DISABLE=1
USER node
CMD ["sh", "-c", "npm run db:deploy && npm run db:seed"]

FROM deps AS builder
COPY . .
# The build only needs the variable to exist. It never opens a connection.
RUN DATABASE_URL=postgresql://not-used-during-build BUILD_STANDALONE=true npm run build

FROM base AS app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
