FROM node:22-slim

WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy application source and build the frontend bundle
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
