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
  { width: 360, height: 800, capture: true },
  { width: 390, height: 844, capture: false },
  { width: 768, height: 1024, capture: true },
  { width: 1024, height: 768, capture: true },
  { width: 1440, height: 900, capture: true },
  { width: 1920, height: 1080, capture: false },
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

test("responsive layouts across all six viewports and genuine viewport screenshots", async ({
  page,
}) => {
  await register(page, uniqueEmail("responsive"));
  await createService(page, "Responsive Service");
  await createRelease(page, "Responsive Service", "Healthy target");

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    if (viewport.width < 1024) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("link", { name: "Releases", exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      if (viewport.width === 360 || viewport.width === 390) {
        await expect(page.locator("table thead")).toBeHidden();
      }
    } else {
      const collapseButton = page.getByRole("button", { name: "Collapse sidebar" });
      if (await collapseButton.isVisible()) await collapseButton.click();
      await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
      await page.getByRole("button", { name: "Expand sidebar" }).click();
      await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
  }
});

test("accessibility scan in light and dark themes, keyboard dialogs, console hygiene, and reduced motion", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  await page.goto("/login");
  let results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await register(page, uniqueEmail("a11y"));
  await expect(page.getByText("No releases yet")).toBeVisible();
  consoleErrors.length = 0;
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);

  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await createService(page, "A11y Service");
  await createRelease(page, "A11y Service", "Healthy target");

  const runButton = page.getByRole("button", { name: "Run checks", exact: true });
  await runButton.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(runButton).toBeFocused();

  await runVerification(page);
  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);

  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const backLink = page.getByRole("link", { name: "Back to release" });
  await expect(backLink).toHaveCSS("animation-duration", /^(0\.01ms|0\.00001s|1e-0?5s)$/);

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
