import type { Node } from "../types/node";
import { decodeDocument, emptyDocument, MAX_DOCUMENT_LENGTH, normalizeDocument, type Document } from "./document";
import { createCloneId } from "./id";

export type Collection = { documents: Document[]; activeId: string | null };
export const emptyCollection: Collection = { documents: [], activeId: null };
export const MAX_DOCUMENTS = 20;
export const MAX_COLLECTION_LENGTH = 4_000_000;
// The local-storage envelope adds a revision after collection encoding.
const REVISION_RESERVE = ',"revision":""'.length + 36;
// Retain the existing independent 12 MB limit for imported/exported files.
export const MAX_FILE_SIZE = 12_000_000;

export function validateBackupFileSize(size: number): void {
  if (size > MAX_FILE_SIZE) throw new Error("Файл завеликий. Максимальний розмір — 12 МБ.");
}

// Apply the same file and structural checks used by import before downloading.
export function prepareBackup(raw: string): string {
  validateBackupFileSize(new Blob([raw]).size);
  if (!decodeCollection(raw).documents.length) throw new Error("Файл не містить збережених розподілів.");
  return raw;
}

export function moveWhole(collection: Collection, id: string, target: number): Collection {
  const index = collection.documents.findIndex(document => document.root?.id === id);
  if (index < 0 || !Number.isInteger(target) || target < 0 || target >= collection.documents.length || target === index) return collection;
  const documents = [...collection.documents];
  documents.splice(target, 0, documents.splice(index, 1)[0]);
  return { ...collection, documents };
}

export function activeDocument(collection: Collection): Document {
  return collection.documents.find((document) => document.root?.id === collection.activeId) ?? emptyDocument;
}
export function encodeCollection(collection: Collection): string {
  return JSON.stringify({ version: 3, ...collection });
}
export function decodeCollection(raw: string): Collection {
  if (raw.length > MAX_COLLECTION_LENGTH) throw new Error("Копія завелика: до 4 мільйонів одиниць UTF-16 для всієї колекції.");
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error("Це не коректний JSON-файл резервної копії."); }
  if (data?.version === 1 || (data?.version === 3 && "root" in data)) {
    const document = decodeDocument(raw);
    return document.root ? { documents: [document], activeId: document.root.id } : emptyCollection;
  }
  if (!data || ![2, 3].includes(data.version) || !Array.isArray(data.documents) || data.documents.length > MAX_DOCUMENTS ||
      (data.activeId !== null && typeof data.activeId !== "string")) throw new Error("Непідтримуваний формат копії Hundred або забагато розподілів.");
  const documents: Document[] = data.documents.map((document: unknown) => {
    if (!document || typeof document !== "object") throw new Error("Некоректні дані розподілу.");
    const candidate = document as Document;
    const restored = decodeDocument(JSON.stringify({ version: data.version === 2 ? 1 : 3, root: candidate.root, pathIds: candidate.pathIds }));
    if (!restored.root) throw new Error("Копія містить порожній розподіл.");
    return restored;
  });
  const ids = new Set(documents.map((document) => document.root!.id));
  if (ids.size !== documents.length) throw new Error("Копія містить розподіли з однаковими ідентифікаторами.");
  const activeId = data.activeId === null ? null : ids.has(data.activeId) ? data.activeId : documents[0]?.root?.id ?? null;
  return { documents, activeId };
}
function collectNodeIds(node: Node, ids: Set<string>): void {
  ids.add(node.id);
  for (const child of node.children) collectNodeIds(child, ids);
}
export function collectCollectionIds(collection: Collection): Set<string> {
  const ids = new Set<string>();
  for (const document of collection.documents) if (document.root) collectNodeIds(document.root, ids);
  return ids;
}
export function cloneDocument(document: Document, nextId: () => string, name?: string, reserved = new Set<string>()): Document {
  if (!document.root) throw new Error("Немає розподілу для копіювання.");
  collectNodeIds(document.root, reserved);
  function clone(node: Node): Node {
    let id = "";
    for (let attempt = 0; attempt < 16; attempt++) {
      const candidate = createCloneId(node.id, nextId);
      if (!reserved.has(candidate)) { id = candidate; break; }
    }
    if (!id) throw new Error("Не вдалося створити унікальний ідентифікатор копії.");
    reserved.add(id);
    return { ...node, id, children: node.children.map(clone) };
  }
  const root = clone(document.root);
  if (name) root.name = name.slice(0, 120);
  const cloned = { root, pathIds: [root.id] };
  if (JSON.stringify({ version: 3, ...cloned }).length > MAX_DOCUMENT_LENGTH) throw new Error("Ціле завелике: до 2 мільйонів одиниць UTF-16.");
  return cloned;
}
export function putDocument(collection: Collection, document: Document): Collection {
  const normalized = normalizeDocument(document);
  if (!normalized.root) return { ...collection, activeId: null };
  const documentLength = JSON.stringify({ version: 3, ...normalized }).length;
  if (documentLength > MAX_DOCUMENT_LENGTH) throw new Error("Ціле завелике: до 2 мільйонів одиниць UTF-16.");
  const exists = collection.documents.some((item) => item.root?.id === normalized.root!.id);
  if (!exists && collection.documents.length >= MAX_DOCUMENTS) throw new Error(`Можна зберегти до ${MAX_DOCUMENTS} розподілів. Видали один із наявних.`);
  const next = { documents: exists ? collection.documents.map((item) => item.root?.id === normalized.root!.id ? normalized : item) : [...collection.documents, normalized], activeId: normalized.root.id };
  const encoded = encodeCollection(next);
  const collectionLength = encoded.length + REVISION_RESERVE;
  if (collectionLength > MAX_COLLECTION_LENGTH) throw new Error("Копія завелика: до 4 мільйонів одиниць UTF-16 для всієї колекції.");
  return next;
}
export function appendImported(collection: Collection, incoming: Collection, nextId: () => string): Collection {
  if (!incoming.documents.length) throw new Error("Файл не містить збережених розподілів.");
  if (collection.documents.length + incoming.documents.length > MAX_DOCUMENTS) throw new Error(`Після імпорту буде більше ${MAX_DOCUMENTS} розподілів. Звільни місце та спробуй ще раз.`);
  const reserved = collectCollectionIds(collection);
  for (const id of collectCollectionIds(incoming)) reserved.add(id);
  const imported = incoming.documents.map((document) => cloneDocument(document, nextId, undefined, reserved));
  const next = { documents: [...collection.documents, ...imported], activeId: imported[0].root!.id };
  const encoded = encodeCollection(next);
  if (encoded.length + REVISION_RESERVE > MAX_COLLECTION_LENGTH) throw new Error("Копія завелика: до 4 мільйонів одиниць UTF-16 для всієї колекції.");
  return next;
}
