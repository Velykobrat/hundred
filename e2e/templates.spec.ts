import { expect, test } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";

async function openLibrary(page: import("@playwright/test").Page) {
  await page.goto("/");
  await expect(page.locator(".resource-library")).toBeVisible();
  if (await page.locator(".home-header-create").isVisible()) await page.locator(".home-header-create").click();
  else await page.getByRole("button", { name: "Створити перше ціле" }).click();
  const choice = page.getByRole("dialog", { name: "Нове ціле" });
  await expect(choice).toBeVisible();
  await choice.getByRole("button", { name: /Використати шаблон/ }).click();
  await expect(page.getByRole("heading", { name: "Шаблони" })).toBeVisible();
}

async function audit(page: import("@playwright/test").Page) {
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
}

async function tabTo(page: import("@playwright/test").Page, target: import("@playwright/test").Locator) {
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate(element => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Target was not reachable by keyboard");
}

test("all template icons match in library and preview in both themes", async ({ page }) => {
  await openLibrary(page);
  const mapping = [["life", "heart"], ["monthly-budget", "wallet"], ["project", "project"], ["company", "people"], ["study-plan", "book"], ["week", "calendar"], ["trip", "pin"], ["goals", "target"]];
  for (const theme of ["dark", "light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const [id, icon] of mapping) {
      const card = page.locator(`[data-template-id="${id}"]`);
      await expect(card.locator(`[data-template-icon="${icon}"][aria-hidden="true"]`)).toBeVisible();
      await card.click();
      await expect(page.locator(`.template-preview [data-template-icon="${icon}"][aria-hidden="true"]`)).toBeVisible();
      await page.getByRole("button", { name: "← Шаблони" }).click();
    }
  }
});

test("library filters and preview do not create data; template copies are independent", async ({ page }) => {
  await openLibrary(page);
  await expect(page.locator(".template-card")).toHaveCount(8);
  await expect(page.locator('.template-card [data-template-icon][aria-hidden="true"]')).toHaveCount(8);
  await audit(page);
  await page.getByRole("button", { name: "Фінанси", exact: true }).click();
  await expect(page.getByRole("button", { name: "Фінанси", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".template-card")).toHaveCount(1);
  await audit(page);
  await page.locator('[data-template-id="monthly-budget"]').click();
  await expect(page.locator('.template-preview [data-template-icon="wallet"][aria-hidden="true"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Місячний бюджет" })).toBeVisible();
  await expect(page.getByText(/25 000 грн · 25%/)).toBeVisible();
  await audit(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents.length)).toBe(0);
  await page.getByRole("button", { name: "← Шаблони" }).click();
  await expect(page.locator('[data-template-id="monthly-budget"]')).toBeFocused();
  await page.locator('[data-template-id="monthly-budget"]').press("Enter");
  await page.getByRole("button", { name: "Використати шаблон", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Місячний бюджет", level: 1 })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Створено з шаблону" })).toBeVisible();
  const first = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents[0]);
  expect(first.pathIds).toEqual([first.root.id]);
  expect(first.root.id).not.toContain("template-");
  await page.getByRole("button", { name: "Головна", exact: true }).click();
  await page.locator(".whole-search-create").click();
  await page.getByRole("dialog").getByRole("button", { name: /Використати шаблон/ }).click();
  await page.locator('[data-template-id="monthly-budget"]').click();
  await page.getByRole("button", { name: "Використати шаблон", exact: true }).click();
  const copies = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents);
  expect(copies).toHaveLength(2);
  expect(copies[0].root.id).not.toBe(copies[1].root.id);
  expect(copies[0].root.children[0].id).not.toBe(copies[1].root.children[0].id);
});

test("English template content is independent of later language changes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Налаштування", exact: true }).click();
  await page.getByRole("button", { name: "ENG" }).click();
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page.getByRole("button", { name: /Create your first whole/i }).click();
  await page.getByRole("button", { name: /Use a template/ }).click();
  await page.locator('[data-template-id="life"]').click();
  await page.getByRole("button", { name: "Use a template", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My life", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "УКР" }).click();
  await page.getByRole("button", { name: "Ціле", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My life", level: 1 })).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!));
  expect(stored.documents[0].root.children[0].name).toBe("Work");
});

test("mobile template library is one column and remains within viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLibrary(page);
  const cards = page.locator(".template-card");
  const a = (await cards.nth(0).boundingBox())!, b = (await cards.nth(1).boundingBox())!;
  expect(b.y).toBeGreaterThan(a.y + a.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('[data-template-id="project"]').click();
  await expect(page.getByText(/Бюджет/).first()).toBeVisible();
  await expect(page.getByText(/100 000 грн/).first()).toBeVisible();
  await audit(page);
});

test("20 saved wholes show an accessible limit without changing data", async ({ page }) => {
  await page.addInitScript(() => {
    const documents = Array.from({ length: 20 }, (_, i) => ({ root: { id: `w${i}`, name: `Whole ${i}`, mode: "structural", weight: 1, children: [] }, pathIds: [`w${i}`] }));
    localStorage.setItem("hundred.document.v1", JSON.stringify({ version: 3, documents, activeId: documents[0].root.id }));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator(".home-header-create").click();
  await page.getByRole("dialog").getByRole("button", { name: /Використати шаблон/ }).click();
  await page.locator('[data-template-id="life"]').click();
  await expect(page.locator(".template-limit")).toContainText("до 20 цілих");
  await audit(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents.length)).toBe(20);
});

test("keyboard flow opens, previews, creates, edits and deletes a template Whole", async ({ page }) => {
  await page.goto("/");
  const start = page.getByRole("button", { name: "Створити перше ціле" });
  await tabTo(page, start);
  await page.keyboard.press("Enter");
  const choice = page.getByRole("dialog", { name: "Нове ціле" });
  await audit(page);
  await tabTo(page, choice.getByRole("button", { name: /Використати шаблон/ }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Шаблони" })).toBeFocused();
  const filter = page.getByRole("button", { name: "Робота", exact: true });
  await tabTo(page, filter);
  await page.keyboard.press("Enter");
  const card = page.locator('[data-template-id="project"]');
  await tabTo(page, card);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Проєкт" })).toBeFocused();
  await tabTo(page, page.getByRole("button", { name: "Використати шаблон", exact: true }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Проєкт", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Головна", exact: true }).click();
  await page.getByRole("button", { name: "Дії для «Проєкт»" }).click();
  await page.getByRole("dialog", { name: "Проєкт" }).getByRole("button", { name: "Редагувати ціле" }).click();
  const edit = page.getByRole("dialog", { name: "Редагувати ціле" });
  await edit.getByLabel("Назва частини", { exact: true }).fill("Мій проєкт");
  await edit.getByRole("button", { name: /Зберегти/ }).click();
  await expect(page.getByRole("button", { name: "Відкрити ціле «Мій проєкт»" })).toBeVisible();
  await page.getByRole("button", { name: "Дії для «Мій проєкт»" }).click();
  await page.getByRole("dialog", { name: "Мій проєкт" }).getByRole("button", { name: "Видалити ціле" }).click();
  await page.getByRole("dialog", { name: "Видалити ціле «Мій проєкт»?" }).getByRole("button", { name: "Видалити ціле" }).click();
  await expect(page.getByText("Тут поки немає цілих.")).toBeVisible();
});

test("template layouts reflow across supported widths and themes", async ({ page }, testInfo) => {
  await openLibrary(page);
  for (const theme of ["dark", "light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [390, 600, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const filters = page.locator(".template-filters button");
      const first = (await filters.nth(0).boundingBox())!, last = (await filters.last().boundingBox())!;
      expect(Math.abs(first.y - last.y)).toBeLessThan(1);
      await page.screenshot({ path: testInfo.outputPath(`templates-${theme}-${width}.png`) });
    }
    await audit(page);
  }
});

test("structural, measured and mixed previews remain readable across widths and themes", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await openLibrary(page);
  for (const theme of ["dark", "light"]) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [390, 600, 768, 1024, 1200, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const id of ["life", "monthly-budget", "project"]) {
        await page.locator(`[data-template-id="${id}"]`).click();
        await expect(page.getByRole("button", { name: "Використати шаблон", exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (width === 390 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`preview-${id}-${theme}-${width}.png`) });
        await page.getByRole("button", { name: "← Шаблони" }).click();
      }
    }
  }
});
