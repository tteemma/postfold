FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN HUSKY=0 npm ci

FROM deps AS seed
COPY scripts/seed-covers.mjs scripts/
COPY src/server/covers/sources.json src/server/covers/
USER node
CMD ["node", "scripts/seed-covers.mjs"]

FROM deps AS build
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --chown=node:node src/server/covers/sources.json /app/cover-sources.json
RUN install -d -m 700 -o node -g node /app/.data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
