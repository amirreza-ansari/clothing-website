import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/ui",
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? "/tmp/lamerd-playwright-results",
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: "npm run dev -- --hostname localhost",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    // The Playwright browser CDN is unreachable here; use the system Chromium.
    launchOptions: { executablePath: "/usr/bin/chromium" },
  },
});
