import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "playwright-core";

const host = "127.0.0.1";
const port = Number(process.env.PORT || 4173);
const url = `http://${host}:${port}`;
const outPath = path.resolve(process.argv[2] || "artifacts/skate-trick-graph.png");
const chromiumPath = process.env.CHROMIUM_PATH || "/usr/bin/chromium";
const fullMode = process.env.FULL === "1";
const showHelps = process.env.HELPS === "1";

await fs.mkdir(path.dirname(outPath), { recursive: true });

const server = spawn("npm", ["run", "preview", "--", "--host", host, "--port", String(port)], {
  stdio: "pipe",
  env: process.env,
});

let browser;

try {
  await waitForServer(url);

  browser = await chromium.launch({
    executablePath: chromiumPath,
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });

  const page = await browser.newPage({
    viewport: { width: 1600, height: 1200 },
    deviceScaleFactor: 1,
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector("#cy");
  await page.waitForTimeout(1200);

  if (fullMode) {
    await page.getByRole("button", { name: "full" }).click();
    await page.waitForTimeout(900);
  }

  if (showHelps) {
    await page.getByRole("button", { name: /helps/i }).click();
    await page.waitForTimeout(900);
  }

  const dimensions = await page.evaluate(() => {
    const inner = document.getElementById("graph-inner");
    return {
      width: Math.ceil(inner?.scrollWidth || document.documentElement.scrollWidth),
      height: Math.ceil(inner?.scrollHeight || document.documentElement.scrollHeight),
    };
  });

  await page.setViewportSize({
    width: Math.min(Math.max(dimensions.width + 40, 1600), 3200),
    height: Math.min(Math.max(dimensions.height + 40, 1200), 2400),
  });
  await page.waitForTimeout(250);
  await page.screenshot({ path: outPath, fullPage: true });
  console.log(`screenshot saved to ${outPath}`);
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}

async function waitForServer(targetUrl, timeoutMs = 30000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    if (server.exitCode !== null) {
      throw new Error(`preview server exited early with code ${server.exitCode}`);
    }

    try {
      const response = await fetch(targetUrl);
      if (response.ok) return;
    } catch {}

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`timed out waiting for ${targetUrl}`);
}
