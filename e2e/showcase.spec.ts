import { expect, test, type Page } from "@playwright/test";
import { MongoClient, ObjectId } from "mongodb";

import {
  createRelease,
  createService,
  expectNoHorizontalOverflow,
  register,
  runVerification,
  uniqueEmail,
} from "./helpers.js";

const SCREENSHOT_DIR = "docs/assets/screenshots";

async function dismissToasts(page: Page): Promise<void> {
  const buttons = page.locator('[data-sonner-toast] button[aria-label="Close toast"]');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if ((await buttons.count()) === 0) break;
    await buttons
      .first()
      .click({ timeout: 500 })
      .catch(() => undefined);
    await page.waitForTimeout(100);
  }
}

async function capture(page: Page, filename: string, fullPage = true): Promise<void> {
  await dismissToasts(page);
  await page.waitForTimeout(150);
  await page.screenshot({
    path: `${SCREENSHOT_DIR}/${filename}`,
    fullPage,
  });
}

test("Showcase: end-to-end screenshots across all screens, options, themes, and viewports", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // 1. Auth pages (light, dark, mobile)
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await capture(page, "01-login-light-1440x900.png");

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await capture(page, "02-login-dark-1440x900.png");

  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "04-login-mobile-390x844.png");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await capture(page, "03-register-light-1440x900.png");

  // 2. Register & capture empty onboarding dashboard
  await register(page, uniqueEmail("showcase"), "Tarun Shetty");
  await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
  await capture(page, "05-dashboard-empty-1440x900.png");

  // 3. Service create, edit, and populate two services
  await page.goto("/services/new");
  await expect(page.getByRole("heading", { name: "Create service" })).toBeVisible();
  await capture(page, "10-service-create-1440x900.png");

  const checkoutServiceId = await createService(
    page,
    "checkout-api",
    "Order checkout, payment intent, and confirmation microservice.",
  );
  await page.goto(`/services/${checkoutServiceId}/edit`);
  await expect(page.getByRole("heading", { name: "Edit checkout-api" })).toBeVisible();
  await capture(page, "12-service-edit-1440x900.png");

  await createService(
    page,
    "billing-worker",
    "Subscription renewal, invoice ledger, and webhook delivery processor.",
  );

  // 4. Release create form
  await page.goto("/releases/new");
  await expect(page.getByRole("heading", { name: "Create release" })).toBeVisible();
  await capture(page, "15-release-create-1440x900.png");

  // 5. Release 1 (Passed) + Run dialog + Passed evidence (light & dark)
  const releaseOneId = await createRelease(page, "checkout-api", "Healthy target", {
    environment: "Staging",
    version: "1.4.0",
  });

  await page.getByRole("button", { name: "Run checks", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture(page, "19-run-configuration-dialog-1440x900.png");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await runVerification(page);
  await expect(page.getByText("HEALTH_OK")).toBeVisible();
  await capture(page, "20-run-evidence-passed-light-1440x900.png");

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await capture(page, "21-run-evidence-passed-dark-1440x900.png");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  // 6. Release 2 (Failed business verdict)
  await createRelease(page, "checkout-api", "Wrong-version target", {
    environment: "Development",
    version: "1.4.0",
  });
  await runVerification(page);
  await expect(page.getByText("VERSION_MISMATCH")).toBeVisible();
  await capture(page, "22-run-evidence-failed-1440x900.png");

  // 7. Release 3 (Error verdict via blocked target update)
  const blockedReleaseId = await createRelease(page, "billing-worker", "Healthy target", {
    environment: "Production",
    version: "1.4.1",
  });
  const mongo = new MongoClient(process.env.MONGODB_URI!);
  await mongo.connect();
  await mongo
    .db("releaseproof_e2e")
    .collection("releases")
    .updateOne(
      { _id: new ObjectId(blockedReleaseId) },
      { $set: { "target.baseUrl": "http://localhost:5000/internal/demo-targets/unknown" } },
    );
  await mongo.close();

  await runVerification(page);
  await expect(page.getByText("TARGET_BLOCKED").first()).toBeVisible();
  await capture(page, "23-run-evidence-error-1440x900.png");

  // 8. Release 4 (Unverified so dashboard distribution shows all states cleanly)
  await createRelease(page, "billing-worker", "Healthy target", {
    environment: "Production",
    version: "2.0.0-rc1",
  });

  // 9. Release detail tabs + edit page
  await page.goto(`/releases/${releaseOneId}`);
  await expect(page.getByRole("heading", { name: "Target contract" })).toBeVisible();
  await capture(page, "16-release-detail-contract-1440x900.png");

  await page.getByRole("tab", { name: "Probe preview" }).click();
  await expect(page.getByRole("heading", { name: "Resolved probe targets" })).toBeVisible();
  await capture(page, "17-release-detail-probe-preview-1440x900.png");

  await page.goto(`/releases/${releaseOneId}/edit`);
  await expect(page.getByRole("heading", { name: "Edit 1.4.0" })).toBeVisible();
  await capture(page, "18-release-edit-1440x900.png");

  // 10. Services list & detail with linked releases
  await page.goto("/services");
  await expect(page.getByRole("link", { name: "checkout-api" })).toBeVisible();
  await capture(page, "09-services-list-1440x900.png");

  await page.goto(`/services/${checkoutServiceId}`);
  await expect(page.getByRole("heading", { name: "checkout-api" })).toBeVisible();
  await expect(page.getByRole("link", { name: "1.4.0" }).first()).toBeVisible();
  await capture(page, "11-service-detail-1440x900.png");

  // 11. Releases list (desktop & mobile)
  await page.goto("/releases");
  await expect(page.getByRole("link", { name: "2.0.0-rc1" })).toBeVisible();
  await capture(page, "13-releases-list-1440x900.png");

  await page.setViewportSize({ width: 360, height: 800 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "14-releases-list-mobile-360x800.png");

  // 12. Populated Dashboard across all 6 viewports + dark mode + sidebar + dropdown + sheet
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Release readiness" })).toBeVisible();
  await expect(page.getByText("checkout-api").first()).toBeVisible();
  await capture(page, "dashboard-1440x900.png");

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await capture(page, "06-dashboard-dark-1440x900.png");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "Open user menu" }).click();
  await expect(page.getByRole("menuitem", { name: "Log out" })).toBeVisible();
  await capture(page, "25-user-menu-dropdown-1440x900.png");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await capture(page, "07-dashboard-sidebar-collapsed-1440x900.png");
  await page.getByRole("button", { name: "Expand sidebar" }).click();

  await page.setViewportSize({ width: 1920, height: 1080 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "dashboard-1920x1080.png");

  await page.setViewportSize({ width: 1024, height: 768 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "dashboard-1024x768.png");

  await page.setViewportSize({ width: 768, height: 1024 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "dashboard-768x1024.png");

  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "dashboard-390x844.png");

  await page.setViewportSize({ width: 360, height: 800 });
  await expectNoHorizontalOverflow(page);
  await capture(page, "dashboard-360x800.png");

  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await capture(page, "08-mobile-navigation-sheet-360x800.png", false);
  await page.keyboard.press("Escape");

  // 13. 404 Not Found screen
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/missing-route-preview");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await capture(page, "24-not-found-404-1440x900.png");
});
