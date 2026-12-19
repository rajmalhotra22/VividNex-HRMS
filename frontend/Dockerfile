FROM node:22-bookworm-slim AS build
WORKDIR /opt/web
COPY package*.json ./
RUN npm ci
COPY . .
ENV VITE_API_URL=/api
RUN npm run build
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /opt/web/dist /usr/share/nginx/html
EXPOSE 8080
