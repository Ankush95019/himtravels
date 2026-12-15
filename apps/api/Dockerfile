# GiriCab API (NestJS) - monorepo-aware
# Build context: repo root (set Render Root Directory to repo root, Dockerfile path to apps/api/Dockerfile)
FROM node:20-slim

WORKDIR /app

# Copy root manifests + workspace packages + api
COPY package.json turbo.json ./
COPY packages ./packages
COPY apps/api ./apps/api

# Install dependencies (file: refs resolve from apps/api -> ../../packages)
WORKDIR /app/apps/api
RUN npm install --legacy-peer-deps

# Generate Prisma client and build
RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production
EXPOSE 4000

# Run migrations (only when DATABASE_URL is set — app falls back to in-memory demo mode otherwise), then start.
# Note: nest/tsc emits to dist/apps/api/src/main.js because monorepo package paths pull rootDir up to the repo root.
CMD ["sh", "-c", "if [ -n \"$DATABASE_URL\" ]; then npx prisma migrate deploy; fi; exec node dist/apps/api/src/main.js"]
