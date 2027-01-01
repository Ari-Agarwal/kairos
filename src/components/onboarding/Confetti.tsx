const COLORS = ["var(--scene-sun)", "var(--scene-clay)", "var(--green)", "var(--primary)", "var(--scene-sky)"];

/** One burst, from wherever it's placed. Hidden when motion is reduced. */
export default function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const reach = 90 + ((i * 53) % 110);
        return (
          <span
            key={i} className="confetti absolute h-2 w-3 rounded-sm"
            style={{ background: COLORS[i % COLORS.length], "--dx": `${Math.cos(angle) * reach}px`, "--dy": `${Math.sin(angle) * reach + 60}px`, "--spin": `${(i % 2 ? 1 : -1) * (200 + i * 12)}deg` } as React.CSSProperties}
          />
        );
      })}
    </span>
  );
}
