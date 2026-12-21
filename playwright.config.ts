import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL: process.env.BASE_URL || "http://localhost:3215" },
  webServer: process.env.BASE_URL
    ? undefined
    : [
        { command: "node tests/api.mjs", port: 3217 },
        {
          env: {
            POSTS_ORIGIN: "http://127.0.0.1:3217",
            S3_ENDPOINT: "http://127.0.0.1:3217",
            S3_BUCKET: "fixtures",
            AWS_REGION: "us-east-1",
            AWS_ACCESS_KEY_ID: "fixture",
            AWS_SECRET_ACCESS_KEY: "fixture",
          },
          command: "npm run dev -- --hostname localhost --port 3215",
          url: "http://localhost:3215",
          timeout: 60000,
        },
      ],
  expect: { timeout: 15000 },
});
