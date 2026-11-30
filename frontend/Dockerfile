# ============================================================
# FootBook Frontend — Multi-stage Dockerfile
# Stage 1: Install dependencies
# Stage 2: Build Next.js production bundle
# Stage 3: Lightweight production runner
# ============================================================

# ---------- Stage 1: Dependencies ----------
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml* package-lock.json* ./
RUN corepack enable && corepack prepare pnpm@latest --activate 2>/dev/null; \
    if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile; \
    elif [ -f package-lock.json ]; then npm ci; \
    else npm install; fi

# ---------- Stage 2: Build ----------
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env vars (baked into the JS bundle)
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_ADMIN_CONTACT_EMAIL=admin@footbook.ma
ARG NEXT_PUBLIC_ADMIN_CONTACT_PHONE=+212600000000

ENV DOCKER_BUILD=true
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ADMIN_CONTACT_EMAIL=$NEXT_PUBLIC_ADMIN_CONTACT_EMAIL
ENV NEXT_PUBLIC_ADMIN_CONTACT_PHONE=$NEXT_PUBLIC_ADMIN_CONTACT_PHONE

RUN npx next build

# ---------- Stage 3: Production runner ----------
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy only what's needed to run
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["node", "server.js"]
