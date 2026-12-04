import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  retries: 0,
  reporter: "list",
  outputDir: ".scratch/browser-tests/results",
  use: {
    baseURL: process.env.ATLAS_TEST_URL,
    headless: true,
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ].flatMap(project => ["light", "dark"].map(colorScheme => ({
    name: colorScheme === "light" ? project.name : project.name + "-dark",
    use: { ...project.use, colorScheme },
  }))),
});
