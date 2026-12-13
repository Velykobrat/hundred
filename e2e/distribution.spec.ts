import { expect, test } from "./fixtures";
import { addPart, createWhole } from "./helpers";

test("distribution uses current capacity, preserves data and keeps the map", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createWhole(page, "Budget", "1000");
  await addPart(page, "Housing", "500");
  await addPart(page, "A very long part name that should wrap without covering the amount", "1");
  await expect(page.locator(".allocation-values")).toContainText("499 грн");
  await expect(page.locator(".distribution-panel")).toContainText("0,1%");
  await expect(page.locator(".allocation-strip > span").first()).toHaveAttribute("style", /width: 50%/);
  await addPart(page, "Tiny", "0.000001");
  await expect(page.locator(".distribution-panel")).toContainText("0,0000001%");
  for (const theme of ["dark", "light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [360, 390, 412, 600, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.locator(".distribution-panel .part-name").nth(1)).toBeVisible();
      if (width === 390) await page.screenshot({ path: testInfo.outputPath(`distribution-${theme}.png`) });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root);
  await page.getByRole("button", { name: "Карта", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".resource-map")).toBeVisible();
  await page.getByRole("button", { name: "Розподіл", exact: true }).click();
  await page.getByRole("button", { name: "Відкрити «Housing»" }).click();
  await addPart(page, "Rent", "400");
  await expect(page.locator(".distribution-panel")).toContainText("80%");
  await expect(page.locator(".allocation-values")).toContainText("100 грн");
  await addPart(page, "Utilities", "100");
  await expect(page.locator(".allocation-values")).toContainText("0 грн · 0%");
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root);
  expect(after.children.length).toBe(before.children.length);
  expect(after.children.map((child: { name: string }) => child.name)).toEqual(before.children.map((child: { name: string }) => child.name));
  expect(JSON.stringify(after)).not.toContain("remaining");
});
