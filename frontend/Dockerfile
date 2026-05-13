# ── Stage 1: Build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
ENV REACT_APP_API_URL=/api
RUN npm run build

# ── Stage 2: Production (Nginx) ────────────────────────────────────────────────
FROM nginx:1.25-alpine AS production

# Copy build artifacts
COPY --from=builder /app/build /usr/share/nginx/html

# Custom nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget -qO- http://localhost:80/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]
