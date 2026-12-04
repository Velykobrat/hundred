import { expect, test } from "./fixtures";

test("imported names render as text, not executable markup", async ({ page }) => {
  const name = '<img src=x onerror="window.__hundredXss=1">';
  await page.goto("/");
  await page.getByRole("button", { name: "Маю резервну копію" }).click();
  const dialog = page.getByRole("dialog", { name: "Імпорт резервної копії" });
  const data = { version: 3, activeId: "whole", documents: [{ root: { id: "whole", name, mode: "structural", weight: 1, children: [] }, pathIds: ["whole"] }] };
  await dialog.locator('input[type="file"]').setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await dialog.getByRole("button", { name: "Додати цілі" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __hundredXss?: number }).__hundredXss)).toBeUndefined();
});
