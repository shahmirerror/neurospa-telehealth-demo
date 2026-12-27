import { test, expect } from "@playwright/test";
test("service links, menu, overview and keyboard actions", async ({ page }) => {
  await page.goto("/");
  await page.locator(".dates").waitFor();
  await page.getByRole("link", { name: "Services", exact: true }).click();
  await expect(page.locator("#services")).toBeInViewport();
  await page.locator(".cards .card").last().click();
  await expect(
    page.getByRole("button", { name: /Follow-up Consultation/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "How It Works" }).click();
  await expect(page.locator("#how")).toBeInViewport();
  const question = page.locator("summary").first();
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details").first()).toHaveAttribute("open", "");
  await page.getByRole("link", { name: "Business Benefits" }).click();
  await expect(page.locator(".savings")).toContainText("$4,320");
  await page.getByRole("link", { name: "Explore Clinic Dashboard" }).click();
  await expect(page.locator(".metrics")).toBeVisible();
  await page.getByRole("link", { name: "Patient Experience" }).click();
  await page.getByRole("link", { name: "View all", exact: true }).click();
  await expect(page.locator(".picker")).toBeVisible();
  await page.getByRole("button", { name: "Reset Demo" }).click();
  await page.getByRole("button", { name: "Keep changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
