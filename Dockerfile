# ==============================================================================
# Multi-Stage Production Dockerfile for Eastport International College ERP
# Domain: eastportinternationalcollege.ac.ke
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build & Bundle
# ------------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache libc6-compat

# Copy dependency manifests
COPY package.json package-lock.json* ./

# Clean installation of dependencies
RUN npm ci

# Copy full application source
COPY . .

# Build Vite static assets and bundle server.ts -> dist/server.cjs
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Production Runtime
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Add non-root system user for security compliance
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 eastport && \
    mkdir -p /app/database /app/logs /app/dist && \
    chown -R eastport:nodejs /app

# Copy production artifacts and dependency modules
COPY --from=builder --chown=eastport:nodejs /app/dist ./dist
COPY --from=builder --chown=eastport:nodejs /app/package.json ./package.json
COPY --from=builder --chown=eastport:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=eastport:nodejs /app/ecosystem.config.cjs ./ecosystem.config.cjs

# Switch to non-root user
USER eastport

# Expose standard application port
EXPOSE 3000

# Health check configuration for Docker / Swarm / Kubernetes
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

# Start production server
CMD ["node", "dist/server.cjs"]
