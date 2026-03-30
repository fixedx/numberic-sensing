FROM node:22.21.1 AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install all dependencies (including devDependencies for build)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build the project
ENV NODE_OPTIONS="--max_old_space_size=4096"
RUN pnpm run build

# Production stage
FROM node:22.21.1

WORKDIR /app

# Install pnpm and pm2
RUN npm install -g pnpm pm2

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install only production dependencies
RUN pnpm install --prod --frozen-lockfile

# Copy built files from builder
COPY --from=builder /app/dist ./dist

# Create certs directory (will be mounted at runtime)
RUN mkdir -p /app/certs

# Expose port
EXPOSE 3000

# Start with PM2
CMD ["pm2-runtime", "start", "dist/src/main.js", "--name", "luckyer-server", "--node-args", "--max-old-space-size=4096"]
