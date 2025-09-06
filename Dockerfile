# Stage 1: Build the application
FROM oven/bun:1 AS base
WORKDIR /usr/src/app

COPY package.json bun.lock* ./

RUN bun install --frozen-lockfile

COPY . .

ARG VITE_CONVEX_URL
ARG VITE_CONVEX_DASHBOARD_URL
ENV VITE_CONVEX_URL=$VITE_CONVEX_URL
ENV VITE_CONVEX_DASHBOARD_URL=$VITE_CONVEX_DASHBOARD_URL

RUN bun run build

# Stage 2: Serve the built application with Nginx
FROM nginx:stable-alpine

COPY --from=base /usr/src/app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]