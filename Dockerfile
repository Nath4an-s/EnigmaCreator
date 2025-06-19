# Stage 1: Build the application
FROM node:18-alpine AS build

WORKDIR /home/node/app

# Copy only dependency manifests first for better caching
COPY package.json package-lock.json ./

RUN npm ci

# Copy only essential files for build
COPY vite.config.ts ./
COPY tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY postcss.config.js tailwind.config.js ./
COPY index.html ./
COPY src ./src

# Inject build-time environment variables for Vite build
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Build the application (Vite/React will use .env at build time)
RUN npm run build



# Stage 2: Serve the application using Caddy
FROM caddy:alpine

# Copy built static files to Caddy's web root
COPY --from=build /home/node/app/dist /usr/share/caddy

# Copy Caddy configuration
COPY caddy/Caddyfile /etc/caddy/Caddyfile

EXPOSE 80 443
# Caddy runs as the default entrypoint
