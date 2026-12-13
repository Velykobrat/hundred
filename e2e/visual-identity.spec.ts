import { expect, test } from "./fixtures";
import { actionsFor, addPart, createWhole } from "./helpers";
import { readFile } from "node:fs/promises";
import { getVisualToken } from "../src/lib/id";

test("measured map is icon-only, accessible and hides icons in tiny tiles", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createWhole(page, "Budget", "1000");
  await addPart(page, "Housing with a long name", "500");
  await addPart(page, "Tiny", "1");
  await page.getByRole("button", { name: "Карта", exact: true }).click();
  const map = page.locator(".resource-map");
  const housing = map.getByRole("button", { name: /Housing with a long name, 500 грн, 50%/ });
  const tiny = map.getByRole("button", { name: /Tiny, 1 грн, 0,1%/ });
  const remaining = map.getByRole("button", { name: /Залишилось/ });
  await expect(housing).toHaveText("");
  await expect(housing.locator("svg")).toBeVisible();
  await expect(housing.locator("svg")).toHaveAttribute("aria-hidden", "true");
  const iconSize = (await housing.locator("svg").boundingBox())!;
  expect(Math.abs(iconSize.width - iconSize.height)).toBeLessThan(1);
  await expect(tiny.locator(".map-icon-wrap")).toBeHidden();
  await expect(remaining).toBeDisabled();
  await expect(remaining.locator("svg")).toHaveCount(0);
  for (const theme of ["dark", "light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [360, 390, 412, 600, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (width === 390 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`map-${theme}-${width}.png`) });
    }
  }
  await housing.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Housing with a long name", level: 1 })).toBeVisible();
});

test("whole creation and unchanged editing keep both appearance fields automatic", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".resource-library")).toBeVisible();
  const create = page.locator(".home-header-create");
  if (await create.isVisible()) await create.click();
  else await page.getByRole("button", { name: "Створити перше ціле" }).click();
  await page.getByRole("button", { name: /Створити з нуля/ }).click();
  await page.getByLabel("Назва", { exact: true }).fill("Automatic");
  await page.locator(".whole-appearance summary").click();
  await expect(page.locator(".node-icon-picker").getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await expect(page.locator(".color-selector").getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await page.getByRole("button", { name: "Створити ціле", exact: true }).click();
  await actionsFor(page, "Automatic", "Редагувати ціле");
  const edit = page.getByRole("dialog", { name: "Редагувати ціле" });
  await edit.locator(".whole-appearance summary").click();
  await expect(edit.locator(".node-icon-picker").getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await expect(edit.locator(".color-selector").getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await edit.getByRole("button", { name: "Зберегти зміни" }).click();
  const root = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root);
  expect(root).not.toHaveProperty("icon");
  expect(root).not.toHaveProperty("color");
});

test("nine measured parts stay icon-only and navigable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createWhole(page, "Week", "1000");
  for (const [index, value] of [550, 100, 90, 70, 60, 40, 30, 20, 10].entries()) {
    await addPart(page, `Part ${index + 1}`, String(value));
  }
  await page.getByRole("button", { name: "Карта", exact: true }).click();
  const map = page.locator(".resource-map");
  await expect(map.locator(".map-tile")).toHaveCount(10);
  await expect(map).toHaveText("");
  await expect(map.getByRole("button", { name: /Part 1, 550 грн, 55%/ })).toBeVisible();
  await expect(map.getByRole("button", { name: /Залишилось, 30 грн, 3%/ })).toBeDisabled();
});

test("appearance selectors save manual choices and restore independent Auto fields", async ({ page }) => {
  await createWhole(page, "Company");
  await page.locator(".add-part-button").click();
  const dialog = page.getByRole("dialog", { name: "Додати частину" });
  await dialog.getByLabel("Назва частини").fill("Team");
  await dialog.locator(".whole-appearance summary").click();
  const icons = dialog.locator(".node-icon-picker");
  const colors = dialog.locator(".color-selector");
  await expect(icons.getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await expect(colors.getByRole("radio", { name: "Автоматичний" })).toBeChecked();
  await expect(icons.locator('[title*="Як у батьківського цілого"]')).toHaveCount(1);
  await icons.getByRole("radio", { name: /^Навчання/ }).check();
  await colors.getByRole("radio", { name: "Індиго" }).check();
  await dialog.getByRole("button", { name: "Додати частину", exact: true }).click();
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root.children[0]);
  expect(stored.icon).toBe("book");
  expect(stored.color).toBe("#555ab5");
  await actionsFor(page, "Team", "Редагувати частину");
  const edit = page.getByRole("dialog", { name: "Редагувати частину" });
  await edit.locator(".whole-appearance summary").click();
  await edit.locator(".node-icon-picker").getByRole("radio", { name: "Автоматичний" }).check();
  await edit.getByRole("button", { name: "Зберегти зміни" }).click();
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root.children[0]);
  expect(stored).not.toHaveProperty("icon");
  expect(stored.color).toBe("#555ab5");
  await actionsFor(page, "Team", "Редагувати частину");
  await edit.locator(".whole-appearance summary").click();
  await edit.locator(".node-icon-picker").getByRole("radio", { name: /^Навчання/ }).check();
  await edit.locator(".color-selector").getByRole("radio", { name: "Автоматичний" }).check();
  await edit.getByRole("button", { name: "Зберегти зміни" }).click();
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root.children[0]);
  expect(stored.icon).toBe("book");
  expect(stored).not.toHaveProperty("color");
  await actionsFor(page, "Team", "Редагувати частину");
  await edit.locator(".whole-appearance summary").click();
  await edit.locator(".node-icon-picker").getByRole("radio", { name: "Автоматичний" }).check();
  await edit.getByRole("button", { name: "Зберегти зміни" }).click();
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root.children[0]);
  expect(stored).not.toHaveProperty("icon");
  expect(stored).not.toHaveProperty("color");
  expect(JSON.stringify(stored)).not.toContain("Source");
});

test("duplicate and backup import preserve automatic map appearance with fresh IDs", async ({ page }) => {
  await createWhole(page, "Budget", "100");
  await addPart(page, "Housing", "50");
  await page.getByRole("button", { name: "Карта", exact: true }).click();
  const tile = page.locator('.resource-map .map-tile[aria-label^="Housing,"]');
  const color = await tile.evaluate(element => getComputedStyle(element).backgroundColor);
  const icon = await tile.locator("svg").innerHTML();
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0].root);
  expect(original).not.toHaveProperty("visualSeed");
  await page.getByRole("button", { name: "Дії для «Budget»" }).click();
  await page.getByRole("button", { name: "Створити копію цілого" }).click();
  await expect(page.getByRole("heading", { name: "Копія — Budget", level: 1 })).toBeVisible();
  if (await page.getByRole("button", { name: "Карта", exact: true }).getAttribute("aria-pressed") !== "true") await page.getByRole("button", { name: "Карта", exact: true }).click();
  await expect(tile).toHaveCSS("background-color", color);
  expect(await tile.locator("svg").innerHTML()).toBe(icon);
  const duplicate = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[1].root);
  expect(duplicate.id).not.toBe(original.id);
  expect(getVisualToken(duplicate.id)).toBe(getVisualToken(original.id));
  expect(duplicate.children[0].id).not.toBe(original.children[0].id);
  expect(getVisualToken(duplicate.children[0].id)).toBe(getVisualToken(original.children[0].id));
  await page.getByRole("button", { name: "Налаштування", exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Завантажити резервну копію/ }).click()]);
  const backup = await readFile((await download.path())!);
  expect(backup.toString()).not.toMatch(/visualSeed|visualToken|effectiveIcon|effectiveColor|resolvedIcon|resolvedColor|styleSource/);
  await page.getByRole("button", { name: /Імпортувати файл/ }).click();
  const importer = page.getByRole("dialog", { name: "Імпорт резервної копії" });
  await importer.getByLabel("Файл резервної копії").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: backup });
  await importer.getByRole("button", { name: "Додати цілі" }).click();
  await expect(importer).toBeHidden();
  const imported = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[2].root);
  expect(imported.id).not.toBe(original.id);
  expect(imported.children[0].id).not.toBe(original.children[0].id);
  expect(getVisualToken(imported.id)).toBe(getVisualToken(original.id));
  expect(getVisualToken(imported.children[0].id)).toBe(getVisualToken(original.children[0].id));
  await page.getByRole("button", { name: "Ціле", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Budget", level: 1 })).toBeVisible();
  if (await page.getByRole("button", { name: "Карта", exact: true }).getAttribute("aria-pressed") !== "true") await page.getByRole("button", { name: "Карта", exact: true }).click();
  await expect(tile).toHaveCSS("background-color", color);
  expect(await tile.locator("svg").innerHTML()).toBe(icon);
});
