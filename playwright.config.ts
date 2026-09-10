import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/ui",
  use: {
    baseURL: "http://127.0.0.1:3000",
    // The Playwright browser CDN is unreachable here; use the system Chromium.
    launchOptions: { executablePath: "/usr/bin/chromium" },
  },
});
