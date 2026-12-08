import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.use({ serviceWorkers: "allow" });

test("bundled templates remain available and create a Whole after an offline reload", async ({ page, context }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  if (!await page.evaluate(() => !!navigator.serviceWorker.controller)) await page.reload({ waitUntil: "networkidle" });
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Відкрити ціле «Моє життя»" })).toBeVisible();
  await page.locator(".whole-search-create").click();
  await page.getByRole("dialog").getByRole("button", { name: /Використати шаблон/ }).click();
  await page.locator('[data-template-id="week"]').click();
  await page.getByRole("button", { name: "Використати шаблон", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Тиждень", level: 1 })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Тиждень", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Налаштування", exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Завантажити резервну копію/ }).click()]);
  const data = await readFile((await download.path())!);
  await page.getByRole("button", { name: /Імпортувати файл/ }).click();
  const dialog = page.getByRole("dialog", { name: "Імпорт резервної копії" });
  await dialog.getByLabel("Файл резервної копії").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: data });
  await dialog.getByRole("button", { name: "Додати цілі" }).click();
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!));
  expect(saved.documents.filter((item: { root: { name: string } }) => item.root.name === "Тиждень")).toHaveLength(2);
});
