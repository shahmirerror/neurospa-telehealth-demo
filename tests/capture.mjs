import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const page = await browser.newPage({
  timezoneId: "America/Los_Angeles",
  reducedMotion: "reduce",
});
page.on("pageerror", (e) => console.error(e));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 180));
});
for (const [path, file] of [
  ["/", "home"],
  ["/book?times=1", "booking"],
  ["/dashboard", "clinic"],
  ["/overview", "overview"],
]) {
  await page.goto((process.env.BASE_URL || "http://localhost:3100") + path);
  await page.waitForSelector(path === "/" ? ".dates" : "h1");
  for (const width of [1440, 390, 375, 768, 1024, 1920]) {
    await page.setViewportSize({
      width,
      height: width < 500 ? 844 : width === 1920 ? 1080 : 960,
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(180);
    await page.screenshot({
      path: "../screenshots/" + file + "-" + width + ".png",
    });
  }
}
await browser.close();
