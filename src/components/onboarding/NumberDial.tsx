import type { Dial } from "@/lib/onboarding/flow";
import { toNumber } from "@/lib/onboarding/draft";

/** A slider for a number. Sits beside the number box, and both stay in step. */
export default function NumberDial({ label, dial, value, decimals, onChange }: {
  label: string; dial: Dial; value: string; decimals?: boolean; onChange: (value: string) => void;
}) {
  const number = toNumber(value);
  const shown = Math.min(dial.to, Math.max(dial.from, number ?? dial.start));
  const fill = ((shown - dial.from) / (dial.to - dial.from)) * 100;
  const set = (raw: string) => onChange(decimals ? String(Number(Number(raw).toFixed(2))) : raw);
  return (
    <input
      type="range" className="dial" min={dial.from} max={dial.to} step={dial.step} value={shown}
      aria-label={`${label} slider`} aria-valuetext={number === null ? "Not added" : value} data-empty={number === null || undefined}
      style={{ "--fill": `${number === null ? 0 : fill}%` } as React.CSSProperties}
      onChange={(e) => set(e.target.value)}
      // Tapping the handle where it already sits doesn't count as a change.
      onPointerUp={(e) => { if (number === null) set(e.currentTarget.value); }}
    />
  );
}
