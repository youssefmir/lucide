# Lucide: build the app, then run the Hono server on Node 24.

FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY --from=build /app/src/levers.ts ./src/levers.ts
COPY --from=build /app/src/screens/fall-prevention/hazards.ts ./src/screens/fall-prevention/hazards.ts
USER node
RUN node --import tsx --input-type=module -e \
    'const { createApp } = await import("./server/app.ts"); const response = await createApp().request("/healthz"); if (!response.ok) throw new Error(`Health check failed (${response.status})`)'
EXPOSE 8080
CMD ["node_modules/.bin/tsx", "server/index.ts"]
