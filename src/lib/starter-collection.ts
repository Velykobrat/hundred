import type { Collection } from "./collection";
import { createId } from "./id";
import { cloneTemplate, getTemplates } from "./templates";

export function createStarterCollection(nextId: () => string = createId): Collection {
  const templates = getTemplates("uk");
  const reserved = new Set<string>();
  const documents = ["life", "monthly-budget"].map(id => cloneTemplate(templates.find(template => template.id === id)!, nextId, reserved));
  return { documents, activeId: documents[0].root!.id };
}
