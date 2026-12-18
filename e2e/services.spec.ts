import { expect, test } from "@playwright/test";

import { createService, register, uniqueEmail } from "./helpers.js";

test("Journey B: service create, details, edit, search, pagination, and duplicate handling", async ({
  page,
}) => {
  await register(page, uniqueEmail("services"));
  await createService(page, "Service Alpha");
  await createService(page, "Service Beta");
  await createService(page, "Service Gamma");

  await page.goto("/services");
  await page.getByRole("link", { name: "Service Beta", exact: true }).click();
  await page.getByRole("link", { name: "Edit service" }).click();
  await page.getByLabel("Service name").fill("Service Beta Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Service Beta Updated" })).toBeVisible();

  await page.goto("/services");
  await page.getByLabel("Search services").fill("Service Alpha");
  await expect(page.getByRole("link", { name: "Service Alpha", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Service Beta Updated", exact: true })).toHaveCount(
    0,
  );

  await page.goto("/services?sort=name&limit=2&page=2");
  await expect(page.getByRole("link", { name: "Service Gamma", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();

  await page.goto("/services/new");
  await page.getByLabel("Service name").fill("Service Beta Updated");
  await page.getByRole("button", { name: "Create service" }).click();
  await expect(page.getByRole("alert")).toContainText("A service with this name already exists.");
});
