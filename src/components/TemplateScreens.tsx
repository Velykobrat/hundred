import { useEffect, useRef, useState } from "react";
import type { Template, TemplateCategory } from "../lib/templates";
import { usePreferences } from "../lib/use-preferences";
import { isMeasuredNode } from "../lib/node-mode";
import { countDescendants, countLevels } from "../lib/tree";
import type { Node } from "../types/node";
import Modal from "./Modal";
import Icon from "./Icon";

function TemplateIcon({ template }: { template: Template }) {
  return <span className={`template-icon template-icon-${template.accent}`} aria-hidden="true" data-template-icon={template.icon}><Icon name={template.icon} width="24" height="24" /></span>;
}

const categories: { id: TemplateCategory | "all"; label: string }[] = [
  { id: "all", label: "Усі" }, { id: "personal", label: "Особисте" }, { id: "work", label: "Робота" },
  { id: "finance", label: "Фінанси" }, { id: "learning", label: "Навчання" },
];

function Amount({ node, parent }: { node: Node; parent?: Node }) {
  const { formatNumber, formatPercent } = usePreferences();
  if (!isMeasuredNode(node)) return null;
  return <span>{formatNumber(node.value)} {node.unit}{parent && isMeasuredNode(parent) && <> · {formatPercent(node.value / parent.value * 100)}</>}</span>;
}

export function NewWholeChoice({ onClose, onScratch, onTemplates }: { onClose: () => void; onScratch: () => void; onTemplates: () => void }) {
  const { t } = usePreferences();
  return <Modal title={t("Нове ціле")} onClose={onClose}>
    <p className="template-subtitle">{t("Як хочеш почати?")}</p>
    <div className="template-choice">
      <button type="button" data-dialog-initial-focus onClick={onScratch}><strong>{t("Створити з нуля")}</strong><span>{t("Створи власну структуру")}</span></button>
      <button type="button" onClick={onTemplates}><strong>{t("Використати шаблон")}</strong><span>{t("Почни з готової структури")}</span></button>
    </div>
  </Modal>;
}

function typeLabel(node: Node, t: (key: string) => string) {
  return t(isMeasuredNode(node) ? "Вимірюваний" : "Структурний");
}

function TemplateCard({ template, onPreview }: { template: Template; onPreview: (id: string) => void }) {
  const { t } = usePreferences();
  const root = template.document.root!;
  const category = categories.find(item => item.id === template.category)!;
  return <button type="button" className="template-card surface" onClick={() => onPreview(template.id)} data-template-id={template.id}>
    <TemplateIcon template={template} />
    <span className="template-meta">{t(category.label)} · {typeLabel(root, t)}</span>
    <strong className="template-card-title">{root.name}</strong>
    <span className="template-stats">{root.children.length} {t("частин")} · {countDescendants(root)} {t("елементів")} · {countLevels(root)} {t("рівнів")}</span>
    {isMeasuredNode(root) && <span className="template-amount"><Amount node={root} /></span>}
    <span className="template-card-list">{root.children.slice(0, 3).map(child => <span key={child.id}><span>{child.name}</span><Amount node={child} /></span>)}
      {root.children.length > 3 && <span>+{root.children.length - 3}</span>}
    </span>
    <span className="template-preview-link">{t("Переглянути")} →</span>
  </button>;
}

export function TemplateLibrary({ templates, onBack, onPreview, returnId }: { templates: Template[]; onBack: () => void; onPreview: (id: string) => void; returnId: string | null }) {
  const { t } = usePreferences();
  const [category, setCategory] = useState<TemplateCategory | "all">("all");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const card = returnId ? document.querySelector<HTMLButtonElement>(`[data-template-id="${returnId}"]`) : null;
    (card ?? heading.current)?.focus({ preventScroll: true });
  }, [returnId]);
  return <section className="template-screen">
    <button type="button" className="template-back" onClick={onBack}>← {t("Назад")}</button>
    <h1 ref={heading} tabIndex={-1}>{t("Шаблони")}</h1>
    <p className="template-subtitle">{t("Почни з готової структури та адаптуй її під себе.")}</p>
    <div className="template-filters" role="group" aria-label={t("Категорії шаблонів")}>
      {categories.map(item => <button key={item.id} type="button" aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{t(item.label)}</button>)}
    </div>
    <div className="template-grid">{templates.filter(item => category === "all" || item.category === category).map(item => <TemplateCard key={item.id} template={item} onPreview={onPreview} />)}</div>
  </section>;
}

function TreePreview({ root }: { root: Node }) {
  const { t } = usePreferences();
  return <ul className="template-tree">{root.children.map(child => <li key={child.id}>
    <div><strong>{child.name}</strong><Amount node={child} parent={root} /></div>
    {child.children.length > 0 && <ul>{child.children.slice(0, 3).map(grandchild => <li key={grandchild.id}><span>{grandchild.name}{grandchild.children.length > 0 && <> · {t("+ ще {count}", { count: countDescendants(grandchild) })}</>}</span><Amount node={grandchild} parent={child} /></li>)}
      {child.children.length > 3 && <li>{t("+ ще {count}", { count: child.children.length - 3 })}</li>}
    </ul>}
  </li>)}</ul>;
}

export function TemplatePreview({ template, full, error, onBack, onUse, onHome }: { template: Template; full: boolean; error: string; onBack: () => void; onUse: () => void; onHome: () => void }) {
  const { t } = usePreferences();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [template.id]);
  const root = template.document.root!;
  const category = categories.find(item => item.id === template.category)!;
  return <section className="template-screen template-preview">
    <button type="button" className="template-back" onClick={onBack}>← {t("Шаблони")}</button>
    <TemplateIcon template={template} />
    <h1 ref={heading} tabIndex={-1}>{root.name}</h1>
    <p className="template-meta">{t(category.label)} · {typeLabel(root, t)}</p>
    <p className="template-subtitle">{template.description}</p>
    <p className="template-stats">{root.children.length} {t("частин")} · {countDescendants(root)} {t("елементів")} · {countLevels(root)} {t("рівнів")}</p>
    {isMeasuredNode(root) && <p className="template-amount"><Amount node={root} /></p>}
    <TreePreview root={root} />
    {full ? <div className="template-limit" role="alert"><strong>{t("Не вдалося використати шаблон.")}</strong><p>{t("У Hundred можна зберегти до 20 цілих. Видали одне з наявних і спробуй ще раз.")}</p><button type="button" className="primary-button" onClick={onHome}>{t("На головну")}</button></div> : <button type="button" className="primary-button template-use" onClick={onUse}>{t("Використати шаблон")}</button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
