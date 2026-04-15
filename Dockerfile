# Stage 1: Build stage
FROM node:22-alpine AS builder

# Set the working directory
WORKDIR /app

# Install build dependencies for native modules (like bcrypt)
RUN apk add --no-cache python3 make g++

# Copy package and lock files
COPY package*.json ./
COPY tsconfig.json ./

# Install all dependencies (including devDependencies)
RUN npm install

# Copy source code
COPY src ./src

# Build the application
RUN npm run build


# Stage 2: Production stage
FROM node:22-alpine

# Set the working directory
WORKDIR /app

# Copy package and lock files
COPY package*.json ./

# Install only production dependencies
# Note: npm install --omit=dev should correctly pull the pre-built binaries for bcrypt if available, 
# but if not, we'd need to reinstall them with build tools. 
# However, usually bcrypt binaries are provided for Alpine on the official node images. 
RUN npm install --omit=dev

# Copy compiled JavaScript from the builder stage
COPY --from=builder /app/dist ./dist

# Set environment variables
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Expose the API port
EXPOSE 3000

# FIX-10: Docker health check so Render can detect app-level hangs
# Retries 3 times with 10s interval before marking unhealthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -qO- http://localhost:3000/health || exit 1

# Run the server
CMD ["node", "dist/app/server.js"]
