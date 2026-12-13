import { NODE_COLORS, type NodeColor } from "./node-color";
import { NODE_ICONS, type NodeIcon } from "./node-icon";
import { getVisualToken } from "./id";
import type { Node } from "../types/node";

export type NodeVisual = { icon: NodeIcon; color: string; family: NodeColor; iconSource: "manual" | "auto"; colorSource: "manual" | "auto" };
type VisualNode = Pick<Node, "id" | "icon" | "color">;

function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return result >>> 0;
}

function shade(color: NodeColor, amount: number): string {
  const channels = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16));
  const target = amount < 0 ? 0 : 255;
  return `#${channels.map(channel => Math.round(channel + (target - channel) * Math.abs(amount)).toString(16).padStart(2, "0")).join("")}`;
}

/** The family is inherited; auto visuals use a stable seed, not the node's position. */
export function resolveNodeVisual(node: VisualNode, parent?: NodeVisual): NodeVisual {
  const seed = getVisualToken(node.id).toString(16).padStart(8, "0");
  const family = node.color ?? parent?.family ?? NODE_COLORS[hash(seed) % NODE_COLORS.length].value;
  const variations = [-0.24, -0.12, 0, 0.08, 0.16];
  return {
    family,
    color: node.color ?? (parent ? shade(family, variations[hash(`color:${seed}`) % variations.length]) : family),
    icon: node.icon ?? NODE_ICONS[hash(`icon:${seed}`) % NODE_ICONS.length].value,
    iconSource: node.icon ? "manual" : "auto",
    colorSource: node.color ? "manual" : "auto",
  };
}

export function resolveVisualPath(path: Node[]): NodeVisual | undefined {
  return path.reduce<NodeVisual | undefined>((visual, node) => resolveNodeVisual(node, visual), undefined);
}

export function findNodeVisual(root: Node, targetId: string, parent?: NodeVisual): NodeVisual | undefined {
  const visual = resolveNodeVisual(root, parent);
  if (root.id === targetId) return visual;
  for (const child of root.children) {
    const found = findNodeVisual(child, targetId, visual);
    if (found) return found;
  }
  return undefined;
}
