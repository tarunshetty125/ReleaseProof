import { expect, test } from "@playwright/test";

import { createService, logout, register, uniqueEmail } from "./helpers.js";

test("Journey A: registration, authenticated navigation, session restoration, and logout", async ({
  page,
}) => {
  await register(page, uniqueEmail("auth"));
  await createService(page, "Auth Service");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Auth Service" })).toBeVisible();
  await logout(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});
