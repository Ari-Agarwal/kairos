import { REGION } from "@/lib/onboarding/college-match";
import { cn } from "@/lib/utils";

// Every state as one tile, roughly where it sits on a map.
const GRID = [
  "AK . . . . . . . . . . ME", ". . . . . . . . . . VT NH", ". WA ID MT ND MN IL WI MI NY RI MA", ". OR NV WY SD IA IN OH PA NJ CT .",
  ". CA UT CO NE MO KY WV VA MD DE .", ". . AZ NM KS AR TN NC SC DC . .", ". . . . OK LA MS AL GA . . .", "HI . . . TX . . . . FL . .",
].map((row) => row.split(" "));
const REGION_OF = new Map(Object.entries(REGION).flatMap(([region, states]) => states.map((s) => [s, region] as const)));

/** A tappable map. The buttons under it do the same job for keyboards and screen readers. */
export default function RegionMap({ value, onToggle }: { value: string[]; onToggle: (region: string) => void }) {
  const tiles = GRID.flatMap((row, y) => row.flatMap((state, x) => (state === "." ? [] : [{ state, x, y }])));
  return (
    <svg viewBox="0 0 288 192" aria-hidden="true" className="mb-4 w-full max-w-md select-none">
      {Object.keys(REGION).map((region) => {
        const on = value.includes(region);
        return (
          <g key={region} onClick={() => onToggle(region)} className="region group cursor-pointer" data-on={on || undefined}>
            {tiles.filter((t) => REGION_OF.get(t.state) === region).map(({ state, x, y }) => (
              <g key={state} transform={`translate(${x * 24} ${y * 24})`}>
                {/* The clear square closes the gaps, so a tap between tiles still counts. */}
                <rect width="24" height="24" fill="transparent" />
                <rect x="1" y="1" width="22" height="22" rx="5" className={cn("transition-[fill] duration-150", on ? "fill-primary" : "fill-[var(--scene-leaf)] group-hover:fill-[var(--green)]")} />
                <text x="12" y="15.5" textAnchor="middle" fontSize="9" className={on ? "fill-bg" : "fill-text"}>{state}</text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
