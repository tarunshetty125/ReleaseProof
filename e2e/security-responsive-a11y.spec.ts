import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import {
  createRelease,
  createService,
  expectNoHorizontalOverflow,
  logout,
  register,
  runVerification,
  uniqueEmail,
} from "./helpers.js";

const viewports = [
  { width: 360, height: 800 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test("Journey E: ownership isolation, origin protection, and invalid targets", async ({
  page,
  request,
}) => {
  await page.goto("/services");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await register(page, uniqueEmail("owner"));
  const serviceId = await createService(page, "Private Service");
  const releaseId = await createRelease(page, "Private Service");
  await runVerification(page);
  const runId = page.url().split("/").at(-1) ?? "";

  await logout(page);
  await register(page, uniqueEmail("intruder"));
  await page.goto(`/services/${serviceId}`);
  await expect(page.getByRole("alert")).toContainText("Service not found.");
  await page.goto(`/releases/${releaseId}`);
  await expect(page.getByRole("alert")).toContainText("Release not found.");
  await page.goto(`/runs/${runId}`);
  await expect(page.getByRole("alert")).toContainText("Run not found.");

  const originResponse = await request.post("/api/services", {
    data: { name: "CSRF Service" },
    headers: { "Content-Type": "application/json" },
  });
  expect(originResponse.status()).toBe(403);
  expect((await originResponse.json()).error.code).toBe("ORIGIN_REJECTED");

  await createService(page, "Intruder Service");
  await page.goto("/releases/new");
  await page.getByLabel("Target base URL").fill("https://evil.example.com");
  await page.getByRole("button", { name: "Create release" }).click();
  await expect(page.getByRole("alert")).toContainText("Target is not allowed.");
});

test("responsive layouts and genuine viewport screenshots", async ({ page }) => {
  await register(page, uniqueEmail("responsive"));
  await createService(page, "Responsive Service");
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    if (viewport.width < 1024) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("link", { name: "Releases", exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      if (viewport.width === 360) {
        await expect(page.locator("table thead")).toBeHidden();
      }
    } else {
      const collapseButton = page.getByRole("button", { name: "Collapse sidebar" });
      if (await collapseButton.isVisible()) await collapseButton.click();
      await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: `docs/assets/screenshots/dashboard-${viewport.width}x${viewport.height}.png`,
      fullPage: true,
    });
  }
});

test("accessibility scan, keyboard dialogs, labels, and reduced motion", async ({ page }) => {
  await page.goto("/login");
  let results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await register(page, uniqueEmail("a11y"));
  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await createService(page, "A11y Service");
  await createRelease(page, "A11y Service");
  const runButton = page.getByRole("button", { name: "Run checks", exact: true });
  await runButton.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(runButton).toBeFocused();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(runButton).toHaveCSS("animation-duration", /^(0\.01ms|0\.00001s|1e-0?5s)$/);
});
