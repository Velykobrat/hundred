import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { actionsFor, addPart, createWhole } from "./helpers";
import type { Page } from "@playwright/test";

async function audit(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
}

test("core screens and dialogs have no automated WCAG violations", async ({ page }) => {
  await page.goto("/");
  await audit(page);
  await page.getByRole("button", { name: "Створити перше ціле" }).click();
  await audit(page);
  await page.getByRole("button", { name: /Створити з нуля/ }).click();
  await audit(page);
  await page.getByLabel("Назва", { exact: true }).fill("Team");
  await page.getByRole("button", { name: "Створити ціле", exact: true }).click();
  await addPart(page, "Member");
  await audit(page);
  await page.getByRole("button", { name: "Список", exact: true }).click();
  await audit(page);
  await page.locator(".add-part-button").click();
  await audit(page);
  await page.keyboard.press("Escape");
  await actionsFor(page, "Member", "Редагувати частину");
  await audit(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Дії для «Member»" }).click();
  await audit(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Налаштування", exact: true }).click();
  await audit(page);
  await page.getByRole("button", { name: "Світла", exact: true }).click();
  await audit(page);
  await page.getByRole("button", { name: /Імпортувати файл/ }).click();
  await audit(page);
  await page.keyboard.press("Escape");
});

test("key controls reflow at narrow zoom-equivalent viewports", async ({ page }) => {
  for (const width of [640, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/");
    await expect(page.locator(".resource-library")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Налаштування", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Інтерфейс" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: /Імпортувати файл/ }).click();
    await expect(page.getByRole("dialog", { name: "Імпорт резервної копії" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
  }
});

test("measured whole has no automated WCAG violations", async ({ page }) => {
  await createWhole(page, "Budget", "100");
  await addPart(page, "Food", "40");
  await audit(page);
});

test("structural cards reflow across widths in both themes", async ({ page }) => {
  await createWhole(page, "Team");
  await addPart(page, "Development");
  await addPart(page, "Operations");
  for (const theme of ["Темна", "Світла"]) {
    await page.getByRole("button", { name: "Налаштування", exact: true }).click();
    await page.getByRole("button", { name: theme, exact: true }).click();
    await page.getByRole("button", { name: "Ціле", exact: true }).click();
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await audit(page);
    }
  }
});
