import { expect, test } from "./fixtures";

test("a multilingual backup above 4 MB imports through the file picker", async ({ page }) => {
  test.setTimeout(60_000);
  const documents = Array.from({ length: 18 }, (_, index) => {
    const id = `whole-${index}`;
    const makeNode = (nodeId: string) => ({ id: nodeId, name: "я".repeat(120), mode: "structural", weight: 1, children: [] });
    return { root: { ...makeNode(id), children: Array.from({ length: 1000 }, (_, part) => makeNode(`${id}-part-${part}`)) }, pathIds: [id] };
  });
  const raw = JSON.stringify({ version: 3, documents, activeId: documents[0].root.id });
  const buffer = Buffer.from(raw);
  expect(buffer.length).toBeGreaterThan(5_000_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Маю резервну копію" }).click();
  const dialog = page.getByRole("dialog", { name: "Імпорт резервної копії" });
  await dialog.getByLabel("Файл резервної копії").setInputFiles({ name: "large.json", mimeType: "application/json", buffer });
  await expect(dialog.getByText("Буде додано цілих:")).toBeVisible();
  await dialog.getByRole("button", { name: "Додати цілі" }).click();
  await expect(dialog).toHaveCount(0);
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("hundred.document.v1")!).documents.map((document: { root: { name: string; children: { name: string }[] } }) => ({ name: document.root.name, children: document.root.children.map(child => child.name) })));
  expect(restored).toEqual(documents.map(({ root }) => ({ name: root.name, children: root.children.map(child => child.name) })));
  await page.reload();
  await page.getByRole("button", { name: "Головна", exact: true }).click();
  await expect(page.locator(".resource-library-grid .resource-card")).toHaveCount(18);
});
