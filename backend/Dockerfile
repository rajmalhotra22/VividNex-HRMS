FROM node:22-bookworm-slim
# Provide a font for the optional Sharp image challenge.
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/api
COPY package*.json ./
RUN npm ci --omit=dev && mkdir -p /var/lib/vividnex && chown node:node /var/lib/vividnex
COPY . .
USER node
ENV NODE_ENV=production PORT=5001
EXPOSE 5001
CMD ["node","server.js"]
