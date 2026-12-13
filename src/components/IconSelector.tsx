import { useId, type CSSProperties } from "react";
import { NODE_ICONS, type NodeIcon } from "../lib/node-icon";
import type { NodeColor } from "../lib/node-color";
import { usePreferences } from "../lib/use-preferences";
import Icon from "./Icon";
import "./IconSelector.css";

export default function IconSelector({ value, color, autoIcon, suggestedIcon, onChange }: { value?: NodeIcon; color?: NodeColor | string; autoIcon?: NodeIcon; suggestedIcon?: NodeIcon; onChange: (icon?: NodeIcon) => void }) {
  const { t } = usePreferences();
  const group = useId();
  const suggested = NODE_ICONS.find(item => item.value === suggestedIcon);
  const options = [{ value: undefined, label: "Автоматичний" }, ...(suggested ? [suggested] : []), ...NODE_ICONS.filter(item => item.value !== suggestedIcon)];
  return <fieldset className="node-icon-picker" style={{ "--icon-color": color ?? "var(--accent)" } as CSSProperties}>
    <legend>{t("Значок")} <span>{t(options.find(option => option.value === value)?.label ?? "Автоматичний")}</span></legend>
    <div className="node-icon-picker-options">
      {options.map(icon => <label className="node-icon-picker-option" key={icon.value ?? "default"} title={`${t(icon.label)}${icon.value && icon.value === suggestedIcon ? ` · ${t("Як у батьківського цілого")}` : ""}`}>
        <input type="radio" name={group} value={icon.value ?? "default"} checked={value === icon.value} onChange={() => onChange(icon.value)} aria-label={`${t(icon.label)}${icon.value && icon.value === suggestedIcon ? ` · ${t("Як у батьківського цілого")}` : ""}`} />
        <span className="node-icon-picker-glyph"><Icon name={icon.value ?? autoIcon ?? "resource"} width="25" height="25" /></span>
      </label>)}
    </div>
  </fieldset>;
}
