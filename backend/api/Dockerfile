# Use official lightweight Node.js 20 image as the base
FROM node:20-slim AS builder

WORKDIR /app

# Copy package descriptors and install all dependencies
COPY package*.json ./
RUN npm install

# Copy configuration and source files
COPY tsconfig.json ./
COPY src/ ./src/

# Compile TypeScript
RUN npm run build

# Stage 2: Run build
FROM node:20-slim

WORKDIR /app

# Copy production package descriptors and install production dependencies
COPY package*.json ./
RUN npm install --only=production

# Copy compiled files from builder stage
COPY --from=builder /app/dist ./dist

# Copy built React frontend static assets (copied during deployment pipeline step)
COPY static/ ./static/

# Configure default port for Cloud Run and execute
EXPOSE 8080
ENV PORT=8080

CMD ["node", "dist/index.js"]
