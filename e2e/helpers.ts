import { expect, type Page } from "@playwright/test";

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@releaseproof.local`;
}

export async function register(page: Page, email: string, name = "E2E User"): Promise<void> {
  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("StrongDemoPass123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
}

export async function logout(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
}

export async function createService(
  page: Page,
  name: string,
  description = "E2E service",
): Promise<string> {
  await page.goto("/services/new");
  await page.getByLabel("Service name").fill(name);
  await page.getByLabel("Description").fill(description);
  await page.getByRole("button", { name: "Create service" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  return page.url().split("/").at(-1) ?? "";
}

export async function createRelease(
  page: Page,
  serviceName: string,
  preset?: string,
  options?: { environment?: "Development" | "Staging" | "Production"; version?: string },
): Promise<string> {
  await page.goto("/releases/new");
  await page.getByLabel("Service").selectOption({ label: serviceName });
  if (preset !== undefined) await page.getByRole("button", { name: preset, exact: true }).click();
  if (options?.environment !== undefined) {
    await page.getByLabel("Environment").selectOption({ label: options.environment });
  }
  if (options?.version !== undefined) {
    await page.getByLabel("Expected version").fill(options.version);
  }
  await page.getByRole("button", { name: "Create release" }).click();
  await expect(page.getByRole("heading", { name: "Target contract" })).toBeVisible();
  return page.url().split("/").at(-1) ?? "";
}

export async function runVerification(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Run checks", exact: true }).click();
  await page.getByRole("button", { name: "Load safe example" }).click();
  await page.getByRole("button", { name: "Run checks", exact: true }).last().click();
  await expect(page.getByText("Overall verdict")).toBeVisible({ timeout: 30_000 });
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const widths = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
}
