import type { Draft } from "@/lib/onboarding/draft";
import type { Scene } from "@/lib/onboarding/flow";
import { cn } from "@/lib/utils";
import { iconFor, OWN_ICON } from "./icons";
import KaiScene from "./KaiScene";

// Where picked interests land around Kai, in percent of the picture.
const SPOTS = [[8, 12], [74, 10], [5, 42], [78, 40], [9, 70], [75, 69], [30, 3], [53, 3]];
const WEATHER: Record<string, { background: string; piece?: string }> = {
  warm: { background: "var(--scene-sand)" }, mild: { background: "var(--scene-leaf)" },
  seasons: { background: "var(--scene-blush)", piece: "h-2 w-3 rounded-[100%_0] bg-[var(--scene-clay)]" },
  snowy: { background: "var(--scene-sky)", piece: "size-2 rounded-full bg-card" },
};

/** Kai's picture, with the student's answers showing up in it. */
export default function KaiStage({ scene, draft, beat, className }: { scene: Scene; draft: Draft; /** Changes whenever Kai should react. */ beat: string; className?: string }) {
  const picked = scene === "interests" ? [...draft.interests, ...draft.hobbies, ...draft.sports, ...draft.activities].slice(-SPOTS.length) : [];
  const weather = scene === "preferences" ? WEATHER[draft.weather] : undefined;
  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden", className)}>
      <div key={beat} className="kai-hop size-full">
        <KaiScene scene={scene} smiling={beat !== ""} bare={picked.length > 0} background={weather?.background} className="size-full" />
      </div>
      {weather?.piece && Array.from({ length: 14 }, (_, i) => (
        <span key={`${draft.weather}-${i}`} className={cn("falling absolute -top-3", weather.piece)} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 0.43) % 4}s` }} />
      ))}
      {picked.map((name, i) => {
        const Icon = iconFor(name) ?? OWN_ICON;
        return (
          <span key={name} className="pop-in absolute flex aspect-square w-[17%] items-center justify-center rounded-full bg-card text-primary shadow-sm" style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}>
            <Icon className="size-[55%]" />
          </span>
        );
      })}
    </div>
  );
}
