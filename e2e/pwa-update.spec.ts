import { expect, test } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { actionsFor, addPart, createWhole } from "./helpers";

async function mockWorker(page: Page, mode: "success" | "error" | "timeout" | "none" | "later") {
  await page.addInitScript((behavior) => {
    const count = Number(sessionStorage.getItem("qa-reloads") || 0);
    sessionStorage.setItem("qa-reloads", String(count + 1));
    const service = new EventTarget() as EventTarget & { controller: object; register: () => Promise<object> };
    service.controller = {};
    const worker = new EventTarget() as EventTarget & { postMessage: (data: unknown) => void };
    worker.postMessage = data => {
      sessionStorage.setItem("qa-message", JSON.stringify(data));
      if (behavior === "error") throw new Error("Message failed");
      if (behavior === "success") setTimeout(() => { service.dispatchEvent(new Event("controllerchange")); service.dispatchEvent(new Event("controllerchange")); }, 100);
    };
    const registration = Object.assign(new EventTarget(), { waiting: behavior === "none" || behavior === "later" ? null : worker as typeof worker | null, installing: null as typeof worker | null, update: async () => registration });
    Object.assign(window, { qaInstallUpdate: () => { registration.installing = worker; registration.dispatchEvent(new Event("updatefound")); registration.installing = null; registration.waiting = worker; worker.dispatchEvent(new Event("statechange")); } });
    service.register = async () => registration;
    Object.defineProperty(navigator, "serviceWorker", { value: service, configurable: true });
  }, mode);
}

test("explicit update sends a message and reloads once", async ({ page }) => {
  await page.clock.install();
  await mockWorker(page, "success");
  await page.goto("/");
  const notice = page.getByRole("status").filter({ hasText: "Доступна нова версія Hundred" });
  await expect(notice).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  await notice.getByRole("button", { name: "Оновити зараз" }).click();
  await expect(page.locator(".pwa-update").getByRole("button", { name: "Оновити зараз" })).toBeDisabled();
  await expect(page.locator(".pwa-update")).toContainText("Оновлюємо Hundred…");
  await Promise.all([page.waitForEvent("load"), page.clock.fastForward(100)]);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("qa-reloads"))).toBe("2");
  expect(await page.evaluate(() => sessionStorage.getItem("qa-message"))).toBe('{"type":"SKIP_WAITING"}');
});

test("open forms require confirmation; cancel preserves input", async ({ page }) => {
  await mockWorker(page, "success");
  await createWhole(page, "Team");
  await page.locator(".add-part-button").click();
  const form = page.getByRole("dialog", { name: "Додати частину" });
  await form.getByLabel("Назва частини").fill("Unsaved");
  await form.getByRole("button", { name: "Оновити зараз" }).click();
  const confirm = page.getByRole("dialog", { name: "Оновити Hundred?" });
  await expect(confirm).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  await confirm.getByRole("button", { name: "Залишитися" }).click();
  await expect(form.getByLabel("Назва частини")).toHaveValue("Unsaved");
  expect(await page.evaluate(() => sessionStorage.getItem("qa-message"))).toBeNull();
  await form.getByRole("button", { name: "Оновити зараз" }).click();
  await Promise.all([page.waitForEvent("load"), confirm.getByRole("button", { name: "Оновити", exact: true }).click()]);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("qa-reloads"))).toBe("2");
});

test("message failure is visible and allows retry", async ({ page }) => {
  await mockWorker(page, "error");
  await page.goto("/");
  await page.getByRole("button", { name: "Оновити зараз" }).click();
  await expect(page.getByText("Не вдалося застосувати оновлення. Спробуй ще раз або перезапусти Hundred.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Оновити зараз" })).toBeEnabled();
});

test("no waiting worker shows no update notice", async ({ page }) => {
  await mockWorker(page, "none");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Оновити зараз" })).toHaveCount(0);
});

test("a later installed worker becomes available", async ({ page }) => {
  await mockWorker(page, "later");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Створити перше ціле" })).toBeVisible();
  await page.evaluate(() => (window as unknown as { qaInstallUpdate: () => void }).qaInstallUpdate());
  await expect(page.getByRole("button", { name: "Оновити зараз" })).toBeVisible();
});

test("creating a Whole warns before updating", async ({ page }) => {
  await mockWorker(page, "success");
  await page.goto("/");
  await page.getByRole("button", { name: "Створити перше ціле" }).click();
  await page.getByRole("button", { name: /Створити з нуля/ }).click();
  await page.getByLabel("Назва", { exact: true }).fill("Unsaved Whole");
  await page.getByRole("button", { name: "Оновити зараз" }).focus();
  await page.keyboard.press("Enter");
  const confirm = page.getByRole("dialog", { name: "Оновити Hundred?" });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole("button", { name: "Залишитися" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Назва", { exact: true })).toHaveValue("Unsaved Whole");
});

test("editing and importing expose the update warning in their dialogs", async ({ page }) => {
  await mockWorker(page, "success");
  await createWhole(page, "Team");
  await addPart(page, "Part");
  await actionsFor(page, "Part", "Редагувати частину");
  const editor = page.getByRole("dialog", { name: "Редагувати частину" });
  await editor.getByLabel("Назва частини").fill("Unsaved edit");
  await editor.getByRole("button", { name: "Оновити зараз" }).click();
  await page.getByRole("dialog", { name: "Оновити Hundred?" }).getByRole("button", { name: "Залишитися" }).click();
  await expect(editor.getByLabel("Назва частини")).toHaveValue("Unsaved edit");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Налаштування", exact: true }).click();
  await page.getByRole("button", { name: /Імпортувати файл/ }).click();
  const importer = page.getByRole("dialog", { name: "Імпорт резервної копії" });
  await importer.getByRole("button", { name: "Оновити зараз" }).click();
  await expect(page.getByRole("dialog", { name: "Оновити Hundred?" })).toBeVisible();
  await page.getByRole("dialog", { name: "Оновити Hundred?" }).getByRole("button", { name: "Залишитися" }).click();
  await expect(importer).toBeVisible();
});

test("a non-editable actions menu does not require confirmation", async ({ page }) => {
  await mockWorker(page, "success");
  await createWhole(page, "Team");
  await page.getByRole("button", { name: "Дії для «Team»" }).click();
  const menu = page.getByRole("dialog", { name: "Team" });
  await Promise.all([page.waitForEvent("load"), menu.getByRole("button", { name: "Оновити зараз" }).click()]);
  expect(await page.evaluate(() => sessionStorage.getItem("qa-message"))).toBe('{"type":"SKIP_WAITING"}');
});

test("a missing controller change times out with retry feedback", async ({ page }) => {
  await page.clock.install();
  await mockWorker(page, "timeout");
  await page.goto("/");
  await page.getByRole("button", { name: "Оновити зараз" }).click();
  await page.clock.fastForward(10001);
  await expect(page.getByText("Не вдалося застосувати оновлення. Спробуй ще раз або перезапусти Hundred.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Оновити зараз" })).toBeEnabled();
});
