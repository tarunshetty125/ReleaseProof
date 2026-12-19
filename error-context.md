# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ReleaseProof/e2e/auth.spec.ts >> Journey A: registration, authenticated navigation, session restoration, and logout
- Location: ReleaseProof/e2e/auth.spec.ts:5:1

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/register", waiting until "load"

```

# Test source

```ts
  1  | import { expect, type Page } from "@playwright/test";
  2  | 
  3  | export function uniqueEmail(prefix: string): string {
  4  |   return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@releaseproof.local`;
  5  | }
  6  | 
  7  | export async function register(page: Page, email: string, name = "E2E User"): Promise<void> {
> 8  |   await page.goto("/register");
     |              ^ Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
  9  |   await page.getByLabel("Name").fill(name);
  10 |   await page.getByLabel("Email").fill(email);
  11 |   await page.getByLabel("Password", { exact: true }).fill("StrongDemoPass123");
  12 |   await page.getByRole("button", { name: "Create account" }).click();
  13 |   await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
  14 | }
  15 | 
  16 | export async function logout(page: Page): Promise<void> {
  17 |   await page.getByRole("button", { name: "Open user menu" }).click();
  18 |   await page.getByRole("menuitem", { name: "Log out" }).click();
  19 |   await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  20 | }
  21 | 
  22 | export async function createService(
  23 |   page: Page,
  24 |   name: string,
  25 |   description = "E2E service",
  26 | ): Promise<string> {
  27 |   await page.goto("/services/new");
  28 |   console.log("CREATE_SERVICE_URL", page.url(), await page.locator("h1").allTextContents());
  29 |   await page.getByLabel("Service name").fill(name);
  30 |   await page.getByLabel("Description").fill(description);
  31 |   await page.getByRole("button", { name: "Create service" }).click();
  32 |   await expect(page.getByRole("heading", { name })).toBeVisible();
  33 |   return page.url().split("/").at(-1) ?? "";
  34 | }
  35 | 
  36 | export async function createRelease(
  37 |   page: Page,
  38 |   serviceName: string,
  39 |   preset?: string,
  40 | ): Promise<string> {
  41 |   await page.goto("/releases/new");
  42 |   await page.getByLabel("Service").selectOption({ label: serviceName });
  43 |   if (preset !== undefined) await page.getByRole("button", { name: preset, exact: true }).click();
  44 |   await page.getByRole("button", { name: "Create release" }).click();
  45 |   await expect(page.getByRole("heading", { name: "Target contract" })).toBeVisible();
  46 |   return page.url().split("/").at(-1) ?? "";
  47 | }
  48 | 
  49 | export async function runVerification(page: Page): Promise<void> {
  50 |   await page.getByRole("button", { name: "Run checks", exact: true }).click();
  51 |   await page.getByRole("button", { name: "Load safe example" }).click();
  52 |   await page.getByRole("button", { name: "Run checks", exact: true }).last().click();
  53 |   await expect(page.getByText("Overall verdict")).toBeVisible({ timeout: 30_000 });
  54 | }
  55 | 
  56 | export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  57 |   const widths = await page.evaluate(() => ({
  58 |     document: document.documentElement.scrollWidth,
  59 |     viewport: window.innerWidth,
  60 |   }));
  61 |   expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
  62 | }
  63 | 
```