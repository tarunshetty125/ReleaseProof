import { expect, test } from "@playwright/test";
import { MongoClient, ObjectId } from "mongodb";

import { createRelease, createService, register, runVerification, uniqueEmail } from "./helpers.js";

test("Journey C: release create, configure, edit, and filter", async ({ page }) => {
  await register(page, uniqueEmail("releases"));
  await createService(page, "Release Service");
  const releaseId = await createRelease(page, "Release Service");
  expect(releaseId).not.toBe("");

  await page.getByRole("link", { name: "Edit release" }).click();
  await page.getByLabel("Expected version").fill("1.5.0");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Release Service 1.5.0" })).toBeVisible();

  await page.goto("/releases?search=1.5.0");
  await expect(page.getByRole("link", { name: "1.5.0", exact: true })).toBeVisible();
  await page.getByLabel("Filter by readiness").selectOption("passed");
  await expect(page.getByText("No releases found")).toBeVisible();
});

test("Journey D: passing, failed, and error verification evidence", async ({ page }) => {
  await register(page, uniqueEmail("verification"));
  await createService(page, "Verification Service");

  const verdictSection = page.locator("section").filter({ hasText: "Overall verdict" });

  await createRelease(page, "Verification Service");
  await runVerification(page);
  await expect(verdictSection.getByText("Passed", { exact: true })).toBeVisible();
  await expect(page.getByText("HEALTH_OK")).toBeVisible();
  await expect(page.getByText("VERSION_OK")).toBeVisible();
  await expect(page.getByText("CONFIGURATION_OK")).toBeVisible();
  await expect(page.getByText("Run metadata")).toBeVisible();

  await createRelease(page, "Verification Service", "Wrong-version target", {
    environment: "Development",
  });
  await runVerification(page);
  await expect(verdictSection.getByText("Failed", { exact: true })).toBeVisible();
  await expect(page.getByText("VERSION_MISMATCH")).toBeVisible();

  await createRelease(page, "Verification Service", "Unhealthy target", {
    environment: "Production",
  });
  await runVerification(page);
  await expect(verdictSection.getByText("Failed", { exact: true })).toBeVisible();
  await expect(page.getByText("HEALTH_STATUS_MISMATCH")).toBeVisible();

  const releaseId = await createRelease(page, "Verification Service", undefined, {
    version: "1.4.1",
  });
  const client = new MongoClient(process.env.MONGODB_URI!);
  await client.connect();
  await client
    .db("releaseproof_e2e")
    .collection("releases")
    .updateOne(
      { _id: new ObjectId(releaseId) },
      { $set: { "target.baseUrl": "http://localhost:5000/internal/demo-targets/unknown" } },
    );
  await client.close();

  await runVerification(page);
  await expect(verdictSection.getByText("Error", { exact: true })).toBeVisible();
  await expect(page.getByText("TARGET_BLOCKED").first()).toBeVisible();
});
