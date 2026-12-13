import Icon from "./Icon";
import { isMeasuredNode } from "../lib/node-mode";
import NodeMetadata from "./NodeMetadata";
import PartLock from "./PartLock";

import { usePreferences } from "../lib/use-preferences";

import type { Node, LayoutItem } from "../types/node";
import { createTreemap } from "../lib/treemap";
import { remaining } from "../lib/document";
import { resolveNodeVisual, type NodeVisual } from "../lib/node-visual";
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";

const LONG_PRESS_MS = 500;
const LONG_PRESS_MOVE_TOLERANCE = 10;

function StructuralCard({ child, visual, active, onOpen, onActions, onToggleLock, onStart, onMove, onEnd }: { child: Node; visual: NodeVisual; active: boolean; onOpen: (node: Node) => void; onActions: (id: string) => void; onToggleLock: (node: Node) => void; onStart: (id: string) => void; onMove: (x: number, y: number) => void; onEnd: (cancelled: boolean) => void }) {
  const { t } = usePreferences();
  const metadataId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const moveRef = useRef(onMove);
  useEffect(() => { moveRef.current = onMove; }, [onMove]);
  const pointer = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }
  useEffect(() => () => clearTimer(), []);
  useEffect(() => {
    const element = button.current;
    if (!element) return;
    const touchMove = (event: TouchEvent) => {
      if (!pointer.current?.dragging) return;
      const touch = event.touches[0];
      if (!touch) return;
      event.preventDefault();
      moveRef.current(touch.clientX, touch.clientY);
    };
    element.addEventListener("touchmove", touchMove, { passive: false });
    return () => element.removeEventListener("touchmove", touchMove);
  }, []);
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    suppressClick.current = false;
    clearTimer();
    const element = event.currentTarget;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: active };
    if (active) { suppressClick.current = true; element.setPointerCapture(event.pointerId); onStart(child.id); return; }
    const pointerId = event.pointerId;
    timer.current = setTimeout(() => {
      timer.current = null;
      suppressClick.current = true;
      if (!pointer.current) return;
      pointer.current.dragging = true;
      if (element.isConnected) element.setPointerCapture(pointerId);
      // The newly opened sheet can appear under the still-pressed finger.
      // Do not let the release activate an action in that sheet.
      const cleanup = () => {
        document.removeEventListener("click", blockReleaseClick, true);
        document.removeEventListener("pointerdown", nextPress, true);
      };
      const nextPress = (press: globalThis.PointerEvent) => { if (press.pointerId === pointerId) cleanup(); };
      const blockReleaseClick = (click: MouseEvent) => {
        if (click instanceof globalThis.PointerEvent && click.pointerId === pointerId) {
          click.preventDefault();
          click.stopPropagation();
          cleanup();
        }
      };
      const finish = (release: globalThis.PointerEvent) => {
        if (release.pointerId !== pointerId) return;
        document.removeEventListener("pointerup", finish, true);
        document.removeEventListener("pointercancel", finish, true);
        document.addEventListener("pointerdown", nextPress, true);
        setTimeout(cleanup, 500);
      };
      document.addEventListener("click", blockReleaseClick, true);
      document.addEventListener("pointerup", finish, true);
      document.addEventListener("pointercancel", finish, true);
      onStart(child.id);
    }, LONG_PRESS_MS);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current;
    if (start && start.id === event.pointerId && start.dragging) { onMove(event.clientX, event.clientY); return; }
    if (start && start.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > LONG_PRESS_MOVE_TOLERANCE) {
      clearTimer();
      pointer.current = null;
      suppressClick.current = true;
    }
  }
  function end(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    if (pointer.current?.id === event.pointerId) { const dragging = pointer.current.dragging; pointer.current = null; if (dragging) onEnd(cancelled); }
    clearTimer();
  }
  return <div data-reorder-id={child.id} className="surface structural-card" style={{ "--part-color": visual.color } as CSSProperties}>
    <button ref={button} type="button" className="structural-card-open" aria-label={t("Відкрити «{p0}»", {p0: child.name})} aria-disabled={Boolean(child.locked)} aria-describedby={isMeasuredNode(child) ? metadataId : undefined}
      onPointerDown={start} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
        if (!active && !child.locked) onOpen(child);
      }}>
      <span className="structural-card-utility" aria-hidden="true"><Icon name={visual.icon} style={{ color: visual.color }} /></span><span className="structural-card-title"><strong>{child.name}</strong></span>{isMeasuredNode(child) && <span id={metadataId}><NodeMetadata node={child} /></span>}
    </button>
    <PartLock node={child} onToggle={onToggleLock} />
    <button type="button" data-actions-trigger className="icon-button structural-card-actions" aria-label={t("Дії для «{p0}»", {p0: child.name})} onClick={() => onActions(child.id)}><Icon name="more" /></button>
  </div>;
}

type Props = { node: Node; parentVisual?: NodeVisual; onOpen: (node: Node) => void; onActions: (id: string) => void; onToggleLock: (node: Node) => void; onReorder: (id: string, target: number) => void; onReorderStart: () => void };
function StructuralGrid({ node, parentVisual, onOpen, onActions, onToggleLock, onReorder, onReorderStart }: Props) {
  const { t } = usePreferences();
  const [active, setActive] = useState(false);
  const grid = useRef<HTMLElement>(null);
  const dragged = useRef<string | null>(null);
  const target = useRef(-1);
  useEffect(() => {
    if (!active) return;
    const outside = (event: globalThis.PointerEvent) => { if (event.target instanceof globalThis.Node && !grid.current?.contains(event.target)) setActive(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setActive(false); };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", escape); };
  }, [active]);
  function start(id: string) { dragged.current = id; target.current = node.children.findIndex(child => child.id === id); setActive(true); onReorderStart(); }
  function move(x: number, y: number) {
    const card = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-reorder-id]");
    if (!card || !grid.current?.contains(card)) return;
    const index = node.children.findIndex(child => child.id === card.dataset.reorderId);
    if (index >= 0) target.current = index;
  }
  function end(cancelled: boolean) {
    const id = dragged.current; dragged.current = null;
    if (cancelled) { setActive(false); return; }
    if (id && target.current >= 0 && node.children.findIndex(child => child.id === id) !== target.current) { onReorder(id, target.current); setActive(false); }
  }
  return <section ref={grid} aria-label={t("Структура частин")} className={`structural-grid${active ? " is-reordering" : ""}`}>
    {active && <span className="sr-only" role="status">{t("Режим перестановки")}</span>}
    {node.children.map(child => <StructuralCard key={child.id} child={child} visual={resolveNodeVisual(child, parentVisual ?? resolveNodeVisual(node))} active={active} onOpen={onOpen} onActions={onActions} onToggleLock={onToggleLock} onStart={start} onMove={move} onEnd={end} />)}
  </section>;
}

export default function Treemap({ node, parentVisual, onOpen, onActions, onToggleLock, onReorder, onReorderStart }: Props) {
  const { t, language, formatNumber, formatPercent } = usePreferences();
  if (!isMeasuredNode(node)) return <StructuralGrid key={node.id} node={node} parentVisual={parentVisual} onOpen={onOpen} onActions={onActions} onToggleLock={onToggleLock} onReorder={onReorder} onReorderStart={onReorderStart} />;
  const totalValue = node.value;
  const unit = node.unit;
  const visual = parentVisual ?? resolveNodeVisual(node);
  const free = remaining(node);
  const items: LayoutItem[] = node.children.map((child) => ({ node: child, x: 0, y: 0, width: 0, height: 0 }));
  if (free > 0) items.push({ remainingValue: free, x: 0, y: 0, width: 0, height: 0, isRemaining: true });
  const layout = createTreemap(items);
  return (
          <section aria-label={t("Карта частин цілого")} className="resource-map relative aspect-square w-full overflow-hidden rounded-[24px] border border-white/10 bg-neutral-900">
            {layout.map(
              (item) => {
                const { node, x, y, width, height, isRemaining } = item;
                if (!isRemaining && (!node || !isMeasuredNode(node))) return null;
                const value = item.isRemaining ? item.remainingValue : isMeasuredNode(item.node) ? item.node.value : 0;
                const percent = (value / totalValue) * 100;
                const share = percent > 0 && percent < 0.1 ? `${new Intl.NumberFormat(language === "uk" ? "uk-UA" : "en-US", { maximumSignificantDigits: 3 }).format(percent)}%` : formatPercent(percent);
                const childVisual = node ? resolveNodeVisual(node, visual) : undefined;
                const label = `${isRemaining ? t("Залишилось") : node!.name}, ${formatNumber(value)} ${unit}, ${share}`;
                return <button
                  key={isRemaining ? "remaining-tile" : `node-${node!.id}`}
                  type="button"
                  disabled={isRemaining}
                  aria-disabled={isRemaining || Boolean(node?.locked)}
                  aria-label={label}
                  title={label}
                  onClick={() => { if (node && !node.locked) onOpen(node); }}
                  className={`map-tile map-icon-tile absolute overflow-hidden ${isRemaining ? "cursor-default" : "cursor-pointer hover:z-20 hover:brightness-110"}`}
                  style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`, backgroundColor: childVisual?.color ?? "var(--map-free)" }}
                >{childVisual && <span className="map-icon-wrap" aria-hidden="true"><Icon name={childVisual.icon} /></span>}</button>;
              }
            )}
          </section>

  );
}


