FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS deps
WORKDIR /app
COPY package*.json ./
RUN HUSKY=0 npm ci

FROM deps AS seed
COPY scripts/seed-covers.mjs scripts/
COPY src/server/covers/sources.json src/server/covers/
USER node
CMD ["node", "scripts/seed-covers.mjs"]

FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build

FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --chown=node:node src/server/covers/sources.json /app/cover-sources.json
RUN install -d -m 700 -o node -g node /app/.data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
