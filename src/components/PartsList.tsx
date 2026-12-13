import { isMeasuredNode } from "../lib/node-mode";
import NodeMetadata from "./NodeMetadata";

import { usePreferences } from "../lib/use-preferences";
import type { Node } from "../types/node";
import { getNodeColor } from "../lib/format";
import { resolveNodeVisual, type NodeVisual } from "../lib/node-visual";
import Icon from "./Icon";
import PartLock from "./PartLock";
import { useId } from "react";

export default function PartsList({ node, free, atLimit, onOpen, onActions, onToggleLock, distribution = false, parentVisual }: { node: Node; free: number; atLimit: boolean; onOpen: (node: Node) => void; onActions: (id: string) => void; onToggleLock: (node: Node) => void; distribution?: boolean; parentVisual?: NodeVisual }) {
  const { t, language, formatPercent } = usePreferences();
  const formatShare = (value: number) => value > 0 && value < 0.1
    ? `${new Intl.NumberFormat(language === "uk" ? "uk-UA" : "en-US", { maximumSignificantDigits: 3 }).format(value)}%`
    : formatPercent(value);
  const descriptionId = useId();
  return <section className={`surface parts-panel${distribution ? " distribution-panel" : ""}`} aria-labelledby="parts-heading">
    <div className="parts-heading">
      <h2 id="parts-heading">{t("Частини")}{" "}<span>{node.children.length}</span></h2>
    </div>
    {node.children.length ? <ul className="parts-list">
      {node.children.map((child, index) => <li key={child.id} className="part-row">
        <button type="button" className="part-open" onClick={() => { if (!child.locked) onOpen(child); }} aria-disabled={Boolean(child.locked)} aria-label={t("Відкрити «{p0}»", {p0: child.name})} aria-describedby={`${descriptionId}-value-${index}${!distribution && isMeasuredNode(node) && isMeasuredNode(child) ? ` ${descriptionId}-percent-${index}` : ""}`}>
          {parentVisual ? <Icon name={resolveNodeVisual(child, parentVisual).icon} className="part-node-icon" style={{ color: resolveNodeVisual(child, parentVisual).color }} width="18" height="18" /> : child.icon ? <Icon name={child.icon} className="part-node-icon" style={{ color: getNodeColor(child) }} width="18" height="18" /> : <span className="part-color" style={{ backgroundColor: getNodeColor(child) }} aria-hidden="true" />}
          <span className="part-copy">
            <span className="part-name">{child.name}</span>
            <span id={`${descriptionId}-value-${index}`} className="part-value">{<NodeMetadata node={child} />}{isMeasuredNode(child) && child.children.length && !distribution ? t(" · частин: {p0}", {p0: child.children.length}) : ""}{distribution && isMeasuredNode(node) && isMeasuredNode(child) && <><span aria-hidden="true"> · </span>{" "}<span id={`${descriptionId}-percent-${index}`}>{formatShare(child.value / node.value * 100)}</span></>}</span>
            {distribution && isMeasuredNode(node) && isMeasuredNode(child) && <span className="distribution-track" aria-hidden="true"><span style={{ width: `${Math.min(100, child.value / node.value * 100)}%`, backgroundColor: parentVisual ? resolveNodeVisual(child, parentVisual).color : getNodeColor(child) }} /></span>}
          </span>
          {!distribution && isMeasuredNode(node) && isMeasuredNode(child) && <span id={`${descriptionId}-percent-${index}`} className="part-percent">{formatPercent(child.value / node.value * 100)}</span>}
          <Icon name="chevron" className="part-chevron" width="15" height="15" />
        </button>
        <PartLock node={child} onToggle={onToggleLock} />
        <button type="button" data-actions-trigger className="icon-button part-actions" aria-label={t("Дії для «{p0}»", {p0: child.name})} onClick={() => onActions(child.id)}><Icon name="more" /></button>
      </li>)}
    </ul> : <p className="parts-empty">{t("Тут поки немає частин.")}</p>}
    {atLimit && <p className="parts-note text-amber-300">{t("Досягнуто межі розміру. Можна редагувати наявні частини.")}</p>}
    {isMeasuredNode(node) && free === 0 && <p className="parts-note">{t("Усе розподілено. Зменш частину, щоб звільнити місце.")}</p>}
  </section>;
}
