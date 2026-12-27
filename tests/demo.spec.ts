import { test, expect, Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import {
  availability,
  seed,
  instant,
  CA,
  time,
  day,
  Visit,
  Data,
  offset,
} from "../lib/model";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const click = (p: Page, name: string) => button(p, name).click();
const state = (p: Page): Promise<Data> =>
  p.evaluate(() => JSON.parse(localStorage.getItem("neurospa.demo.1")!));
async function route(p: Page, path: string) {
  const response = await p.goto(path);
  expect(response?.ok()).toBeTruthy();
  await p
    .locator(path === "/" ? ".dates" : "h1")
    .first()
    .waitFor();
}
test("booking to reset", async ({ page: p }) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await route(p, "/");
  await expect
    .poll(() =>
      p
        .locator("main img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  const baseline = await state(p);
  await click(p, "Next dates");
  await click(p, "Previous dates");
  await p.locator(".dates button").nth(1).click();
  await p.locator(".slotlist a").first().click();
  await expect(p.locator(".choice").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click(p, "Continue");
  const at = p.locator(".slotlist [aria-pressed=true]");
  const selected = await at.innerText();
  await p.getByLabel("Your time zone").selectOption("Asia/Tokyo");
  await expect(at).not.toHaveText(selected);
  await click(p, "24h");
  await expect(at).not.toContainText(/AM|PM/);
  await click(p, "12h");
  await p.getByLabel("Your time zone").selectOption(CA);
  await expect(at).toHaveText(selected);
  await click(p, "Continue");
  await click(p, "Continue");
  await expect(p.locator("main [role=alert]")).toBeVisible();
  await p.getByLabel("Fictional profile").selectOption("1");
  await click(p, "Use Sample Patient");
  await click(p, "Continue");
  await click(p, "Continue");
  await expect(p.locator("main [role=alert]")).toBeVisible();
  for (const box of await p.getByRole("checkbox").all()) await box.check();
  await click(p, "Continue");
  await expect(p.locator("dl")).toContainText("Samira");
  await click(p, "Confirm Demo Appointment");
  await expect(
    p.getByRole("heading", { name: "Demo appointment confirmed" }),
  ).toBeVisible();
  const id = await p.getByTestId("reference").innerText();
  const getVisit = async () =>
    (await state(p)).visits.find((v) => v.id === id) as Visit;
  const v = await getVisit();
  expect(
    availability(await state(p), v.minutes, Date.now()).open,
  ).not.toContain(v.at);
  const pending = p.waitForEvent("download");
  await click(p, "Add to Calendar");
  const file = await pending;
  const body = await readFile(await file.path(), "utf8");
  expect(body).toContain(
    "DTSTART:" +
      new Date(v.at).toISOString().replace(/[-:]/g, "").split(".")[0] +
      "Z",
  );
  for (const name of [
    "Email preview",
    "SMS reminder preview",
    "Joining instructions",
  ]) {
    await click(p, name);
    await expect(p.getByRole("dialog")).toBeVisible();
    await p.keyboard.press("Escape");
  }
  const staff = await p.context().newPage();
  await route(staff, "/dashboard/appointments");
  await expect(staff.locator("tbody")).toContainText(id);
  await p
    .getByRole("link", { name: "Manage appointment", exact: true })
    .last()
    .click();
  await p.waitForURL("**/manage**");
  await p.getByLabel("Your time zone").selectOption("Europe/London");
  await p.getByLabel("Preferred communication").selectOption("SMS");
  await click(p, "Reschedule");
  await p.locator(".slotlist button").first().click();
  await click(p, "Confirm reschedule");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  const updated = await getVisit();
  expect(updated.at).not.toEqual(v.at);
  expect(updated.method).toBe("SMS");
  expect(updated.zone).toBe("Europe/London");
  const opened = availability(await state(p), v.minutes, Date.now()).open;
  expect(opened).toContain(v.at);
  expect(opened).not.toContain(updated.at);
  await expect(staff.locator("tr").filter({ hasText: id })).toContainText(
    time(updated.at, CA),
  );
  await click(p, "Cancel appointment");
  await click(p, "Keep appointment");
  await click(p, "Cancel appointment");
  await click(p, "Confirm cancellation");
  await expect(staff.locator("tr").filter({ hasText: id })).toContainText(
    "Cancelled",
  );
  expect(availability(await state(p), v.minutes, Date.now()).open).toContain(
    updated.at,
  );
  await click(p, "Reset Demo");
  await p.getByRole("dialog").getByText("Reset Demo", { exact: true }).click();
  await expect(p.locator(".dates")).toBeVisible();
  expect((await state(p)).visits.length).toBe(baseline.visits.length);
  expect(errors).toEqual([]);
});
test("DST and international date boundaries", () => {
  expect(instant("2027-03-14", 540, CA) - instant("2027-03-13", 540, CA)).toBe(
    23 * 3600000,
  );
  expect(instant("2027-11-07", 540, CA) - instant("2027-11-06", 540, CA)).toBe(
    25 * 3600000,
  );
  expect(day(instant("2027-01-01", 960, CA), "Asia/Tokyo")).toBe("2027-01-02");
  const now = instant("2027-03-08", 360, CA),
    data = seed(now);
  expect(data.visits.length).toBeGreaterThan(35);
  const before = availability(data, 60, now);
  expect(before.full.length).toBeGreaterThan(0);
  expect(
    before.open.every((t) => day(t, CA) < offset(day(now, CA), 60)),
  ).toBeTruthy();
  data.settings = { ...data.settings, days: [] };
  expect(availability(data, 30, now).open.length).toBe(0);
});
test("clinic controls and appointment statuses", async ({ page: p }) => {
  await route(p, "/dashboard");
  await p.getByLabel("Date range").selectOption("7");
  await p.locator(".log").first().click();
  await click(p, "Close");
  await route(p, "/dashboard/appointments");
  await click(p, "Next page");
  await click(p, "Previous page");
  await p.getByLabel("Search sample visits").fill("invalid");
  await expect(p.getByText("No matching sample appointments.")).toBeVisible();
  await click(p, "Clear");
  await p.getByLabel("Sort").selectOption("Patient");
  await p.getByLabel("Visit type").selectOption("1");
  await click(p, "Clear");
  for (const [filter, action] of [
    ["Pending", "Confirm appointment"],
    ["Confirmed", "Mark as no-show"],
    ["Confirmed", "Mark as completed"],
    ["Confirmed", "Cancel appointment"],
  ]) {
    await p.getByLabel("Booking status").selectOption(filter);
    await button(p, "Details").first().click();
    await click(p, "Preview reminder");
    await p.keyboard.press("Escape");
    await click(p, action);
    if (action === "Cancel appointment") await click(p, "Confirm cancellation");
    await click(p, "Close");
  }
  await route(p, "/dashboard/calendar");
  await click(p, "Month");
  await click(p, "Next period");
  await click(p, "Previous period");
  await click(p, "Today");
  await p.locator(".entry").first().click();
  await click(p, "Close");
  await click(p, "Day");
  await click(p, "Next period");
  await p.getByText(/^Block availability/).click();
  await p.getByText(/^Unblock/).click();
  await click(p, "Week");
  await click(p, "Add demo appointment");
  await p.locator(".slotlist button").first().click();
  await click(p, "Add appointment");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await p.locator(".entry").first().click();
  await click(p, "Reschedule");
  await p.locator(".slotlist button").first().click();
  await click(p, "Confirm reschedule");
  await click(p, "Close");
});
test("scheduling policies and patient calendar", async ({ page: p }) => {
  await route(p, "/dashboard/availability");
  const before = await state(p);
  const date = day(availability(before, 60, Date.now()).open[0], CA);
  await p.getByLabel("Date", { exact: true }).fill(date);
  await click(p, "Block date");
  await route(p, "/book?times=1");
  await expect(p.locator(".month [aria-pressed=true]")).not.toHaveAttribute(
    "aria-label",
    new Date(date + "T12:00:00").toLocaleDateString("en-US", {
      dateStyle: "full",
    }),
  );
  await click(p, "Next month");
  await click(p, "Previous month");
  await route(p, "/dashboard/availability");
  await click(p, "Remove " + date);
  await click(p, "Add vacation");
  await p.getByLabel("Opening time").selectOption("570");
  await p.getByLabel("Lunch starts").selectOption("690");
  await p.getByLabel("Lunch ends").selectOption("795");
  await p.getByLabel("Closing time").selectOption("990");
  await p.getByLabel("Initial consultation (min)").selectOption("45");
  await p.getByLabel("Buffer (min)").selectOption("30");
  await p.getByLabel("Minimum notice (hours)").selectOption("24");
  await p.getByLabel("Maximum visits per day").selectOption("3");
  for (const n of ["Mon", "Tue", "Wed", "Thu", "Fri"]) await click(p, n);
  await route(p, "/book?times=1");
  await expect(p.getByText(/No openings/)).toBeVisible();
  await route(p, "/dashboard/settings");
  await p.getByLabel("Clinic time zone").selectOption("America/New_York");
  await p.getByLabel("Cancellation & change notice (hours)").selectOption("12");
  for (const input of await p.getByRole("checkbox").all()) await input.click();
  await route(p, "/book");
  await expect(p.getByText(/No visit types/)).toBeVisible();
});
test("route, keyboard, accessibility and responsive checks", async ({
  page: p,
}) => {
  test.setTimeout(180000);
  const issues: string[] = [];
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 160));
  });
  for (const path of [
    "/",
    "/book",
    "/book?times=1",
    "/manage",
    "/confirmation",
    "/dashboard",
    "/dashboard/appointments",
    "/dashboard/calendar",
    "/dashboard/availability",
    "/dashboard/settings",
    "/overview",
  ]) {
    await route(p, path);
    await expect(p.locator("meta[name=robots]")).toHaveAttribute(
      "content",
      /noindex.*nofollow/,
    );
    await p.keyboard.press("Tab");
    for (const width of [375, 390, 768, 1024, 1440, 1920]) {
      await p.setViewportSize({ width, height: 900 });
      if (
        await p.evaluate(
          () => document.getElementById("viewport")!.scrollWidth > innerWidth,
        )
      )
        issues.push("overflow " + path + width);
    }
    const result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of result.violations)
      issues.push(
        path +
          " " +
          v.id +
          " " +
          JSON.stringify(v.nodes.slice(0, 2).map((n) => n.target)),
      );
  }
  await p.getByRole("slider").first().focus();
  const old = await p.locator(".savings").innerText();
  await p.keyboard.press("ArrowRight");
  await expect(p.locator(".savings")).not.toHaveText(old);
  expect(issues).toEqual([]);
});
test("mobile navigation, consent and pending requests", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await route(p, "/dashboard/settings");
  await p.getByLabel("Require staff approval").check();
  await route(p, "/");
  await click(p, "Navigation menu");
  await p.getByRole("link", { name: "Book Consultation", exact: true }).click();
  await p.locator(".choice").nth(1).click();
  await click(p, "Continue");
  await p.locator(".slotlist button").first().click();
  await click(p, "Continue");
  await click(p, "Use Sample Patient");
  await click(p, "Continue");
  for (const c of await p.getByRole("checkbox").all()) await c.check();
  await click(p, "Continue");
  await click(p, "Back");
  await expect(p.getByRole("checkbox").first()).toBeChecked();
  await click(p, "Continue");
  await click(p, "Confirm Demo Appointment");
  await expect(
    p.getByRole("heading", { name: "Appointment requested" }),
  ).toBeVisible();
  await route(p, "/dashboard/appointments");
  await button(p, "Details").first().click();
  await click(p, "Confirm appointment");
  await click(p, "Close");
  await route(p, "/manage");
  await expect(p.locator(".badge")).toHaveText("Confirmed");
});
