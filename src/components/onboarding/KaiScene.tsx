import type { Scene } from "@/lib/onboarding/flow";
import { KaiFigure, type Pose } from "./Kai";

// One picture per onboarding screen: Kai, plus props about what that screen asks.

const INK = "var(--scene-ink)";
const SUN = "var(--scene-sun)";
const CLAY = "var(--scene-clay)";
const PAPER = "var(--card)";
const GREEN = "var(--primary)";
const SKY = "var(--scene-sky)";
const LINE = { stroke: INK, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

interface SceneDef {
  background: string;
  pose: Pose;
  x?: number;
  behind?: React.ReactNode;
  front?: React.ReactNode;
}

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${scale})`} d="M0 0 a14 14 0 0 1 4 -27 a20 20 0 0 1 38 -3 a15 15 0 0 1 8 30 Z" fill={PAPER} />;
}

function Pin({ x, y, color = CLAY, scale = 1 }: { x: number; y: number; color?: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0 C-5 -12 -15 -18 -15 -30 A15 15 0 1 1 15 -30 C15 -18 5 -12 0 0 Z" fill={color} />
      <circle cy="-30" r="6" fill={PAPER} />
    </g>
  );
}

function Campus({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-46 -44 L0 -72 L46 -44 Z" fill={CLAY} />
      <rect x="-40" y="-44" width="80" height="44" fill={PAPER} />
      <path d="M-28 -36 V-4 M-10 -36 V-4 M10 -36 V-4 M28 -36 V-4" stroke="var(--scene-sand)" strokeWidth="7" />
      <rect x="-48" y="-5" width="96" height="6" fill={CLAY} />
      <path d="M0 -72 V-92" {...LINE} />
      <path d="M0 -92 L20 -86 L0 -80 Z" fill={GREEN} />
    </g>
  );
}

function Spark({ x, y, color = SUN, r = 8 }: { x: number; y: number; color?: string; r?: number }) {
  return <path transform={`translate(${x} ${y})`} d={`M0 ${-r} Q1.5 -1.5 ${r} 0 Q1.5 1.5 0 ${r} Q-1.5 1.5 ${-r} 0 Q-1.5 -1.5 0 ${-r} Z`} fill={color} />;
}

const SCENES: Record<Scene, SceneDef> = {
  hello: {
    background: "var(--scene-leaf)", pose: "wave", x: 122,
    behind: <><circle cx="46" cy="60" r="26" fill={SUN} /><Cloud x={216} y={120} scale={0.9} /><Campus x={250} y={262} scale={1.05} /></>,
  },
  choose: {
    background: "var(--scene-sand)", pose: "point", x: 118,
    behind: (
      <>
        <rect x="206" y="58" width="82" height="76" rx="10" fill={PAPER} />
        <path d="M220 80 H274 M220 97 H274 M220 114 H252" stroke="var(--scene-leaf)" strokeWidth="9" strokeLinecap="round" />
        <path d="M216 168 H278 Q290 168 290 180 V206 Q290 218 278 218 H240 L226 232 V218 H216 Q204 218 204 206 V180 Q204 168 216 168 Z" fill={GREEN} />
        <circle cx="230" cy="193" r="4" fill={PAPER} /><circle cx="247" cy="193" r="4" fill={PAPER} /><circle cx="264" cy="193" r="4" fill={PAPER} />
      </>
    ),
  },
  about: {
    background: "var(--scene-blush)", pose: "hold",
    behind: <><Spark x={62} y={92} r={13} /><Spark x={256} y={70} color={CLAY} r={10} /><Spark x={272} y={170} r={8} /></>,
    front: (
      <g transform="translate(0 -74)">
        <rect x="-34" y="-25" width="68" height="46" rx="6" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <circle cx="-17" cy="-7" r="7" fill={SUN} /><path d="M-27 12 Q-17 -2 -7 12" fill={SUN} />
        <path d="M2 -10 H24 M2 0 H24 M2 10 H16" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    ),
  },
  timeline: {
    background: "var(--scene-sky)", pose: "point", x: 96,
    behind: (
      <>
        <path d="M150 236 C226 236 176 168 232 168 C286 168 222 96 284 88" fill="none" stroke={PAPER} strokeWidth="14" strokeLinecap="round" />
        <path d="M150 236 C226 236 176 168 232 168 C286 168 222 96 284 88" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="5 8" />
        <circle cx="192" cy="212" r="11" fill={GREEN} /><path d="M187 212 L191 216 L198 208" stroke={PAPER} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="240" cy="167" r="11" fill={SUN} /><Pin x={282} y={88} />
      </>
    ),
  },
  belong: {
    background: "var(--scene-leaf)", pose: "look", x: 102,
    behind: (
      <>
        <circle cx="36" cy="46" r="22" fill={SUN} />
        <path d="M150 262 Q230 196 320 232 V300 H150 Z" fill="var(--primary)" opacity="0.28" />
        <Campus x={246} y={222} scale={0.9} /><Pin x={246} y={124} color={GREEN} scale={1.15} /><Cloud x={176} y={74} scale={0.8} />
      </>
    ),
  },
  interests: {
    background: "var(--scene-sand)", pose: "cheer",
    behind: (
      <>
        <circle cx="56" cy="92" r="25" fill={CLAY} /><path d="M31 92 H81 M56 67 V117 M38 74 Q54 92 38 110 M74 74 Q58 92 74 110" fill="none" stroke={INK} strokeWidth="2" />
        <path d="M246 112 V66 L284 58 V104" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" /><ellipse cx="237" cy="113" rx="11" ry="8" fill={INK} /><ellipse cx="275" cy="105" rx="11" ry="8" fill={INK} />
        <g transform="translate(262 204)"><path d="M-32 4 A32 27 0 1 1 20 22 Q8 24 10 12 Q10 4 -2 6 Q-30 14 -32 4 Z" fill={PAPER} stroke={INK} strokeWidth="2.5" /><circle cx="-16" cy="-7" r="5" fill={CLAY} /><circle cx="0" cy="-15" r="5" fill={SUN} /><circle cx="16" cy="-8" r="5" fill={GREEN} /></g>
        <g transform="translate(58 206)"><rect x="-26" y="-20" width="52" height="36" rx="5" fill={INK} /><path d="M-10 -8 L-17 -2 L-10 4 M10 -8 L17 -2 L10 4 M3 -11 L-3 7" stroke={SUN} strokeWidth="2.5" fill="none" strokeLinecap="round" /><path d="M-34 18 H34" stroke={INK} strokeWidth="5" strokeLinecap="round" /></g>
      </>
    ),
  },
  think: {
    background: "var(--scene-sky)", pose: "think", x: 130,
    behind: (
      <>
        <circle cx="190" cy="112" r="6" fill={PAPER} /><circle cx="203" cy="95" r="9" fill={PAPER} />
        <path d="M214 82 a22 22 0 0 1 8 -40 a28 28 0 0 1 50 -2 a22 22 0 0 1 12 42 Z" fill={PAPER} />
        <path d="M238 54 Q240 44 249 45 Q260 47 256 57 Q250 62 249 67" fill="none" stroke={CLAY} strokeWidth="5" strokeLinecap="round" /><circle cx="249" cy="75" r="3" fill={CLAY} />
      </>
    ),
  },
  fork: {
    background: "var(--scene-leaf)", pose: "look", x: 98,
    behind: (
      <>
        <path d="M214 262 V84" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M206 92 H270 L288 108 L270 124 H206 Z" fill={GREEN} /><path d="M224 144 H166 L150 160 L166 176 H224 Z" fill={CLAY} />
        <path d="M234 102 V110 L227 118 H249 L242 110 V102 M231 102 H245" fill="none" stroke={PAPER} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M188 152 Q180 148 173 152 V168 Q180 164 188 168 Q196 164 203 168 V152 Q196 148 188 152 V168" fill="none" stroke={PAPER} strokeWidth="2.5" strokeLinejoin="round" />
      </>
    ),
  },
  majors: {
    background: "var(--scene-blush)", pose: "hold",
    behind: (
      <>
        <g transform="translate(58 230)"><path d="M-9 -56 V-34 L-27 0 Q-29 8 -20 8 H20 Q29 8 27 0 L9 -34 V-56 Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><path d="M-19 -14 H19 L26 2 Q26 6 20 6 H-20 Q-26 6 -26 2 Z" fill={GREEN} /><path d="M-13 -56 H13" {...LINE} /></g>
        <g transform="translate(262 238)"><rect x="-34" y="-14" width="68" height="15" rx="3" fill={GREEN} /><rect x="-28" y="-29" width="60" height="15" rx="3" fill={SUN} /><rect x="-32" y="-44" width="56" height="15" rx="3" fill={CLAY} /></g>
        <g transform="translate(262 108)"><circle r="25" fill={SKY} stroke={INK} strokeWidth="2.5" /><ellipse rx="11" ry="25" fill="none" stroke={INK} strokeWidth="2" /><path d="M-25 0 H25" stroke={INK} strokeWidth="2" /></g>
        <Spark x={62} y={104} r={14} />
      </>
    ),
    front: <g transform="translate(0 -76)"><path d="M0 -16 Q-18 -25 -38 -18 V18 Q-18 11 0 20 Q18 11 38 18 V-18 Q18 -25 0 -16 Z" fill={PAPER} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><path d="M0 -16 V20" stroke={INK} strokeWidth="2.5" /></g>,
  },
  school: {
    background: "var(--scene-sand)", pose: "point", x: 102,
    behind: (
      <>
        <rect x="172" y="64" width="126" height="96" rx="8" fill={GREEN} /><rect x="172" y="64" width="126" height="96" rx="8" fill="none" stroke={CLAY} strokeWidth="7" />
        <path d="M192 138 L216 120 L238 126 L274 92 M260 90 L276 90 L276 106" fill="none" stroke={PAPER} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M186 232 H290" stroke={CLAY} strokeWidth="9" strokeLinecap="round" /><path d="M198 236 V262 M278 236 V262" stroke={CLAY} strokeWidth="6" strokeLinecap="round" />
        <rect x="204" y="215" width="44" height="12" rx="2" fill={SUN} /><circle cx="268" cy="217" r="10" fill={CLAY} /><path d="M268 207 Q269 201 274 200" {...LINE} fill="none" />
      </>
    ),
  },
  goal: {
    background: "var(--scene-sky)", pose: "cheer", x: 104,
    behind: (
      <>
        <circle cx="274" cy="62" r="24" fill={SUN} />
        <path d="M140 262 L232 118 L320 262 Z" fill={GREEN} /><path d="M232 118 L212 150 L224 146 L234 156 L244 146 L252 151 Z" fill={PAPER} />
        <path d="M232 118 V76" {...LINE} /><path d="M232 76 L264 87 L232 98 Z" fill={CLAY} />
      </>
    ),
  },
  legacy: {
    background: "var(--scene-blush)", pose: "point", x: 106,
    behind: (
      <>
        <rect x="186" y="62" width="106" height="86" rx="4" fill={PAPER} stroke={CLAY} strokeWidth="8" />
        <circle cx="220" cy="98" r="12" fill="var(--scene-skin)" /><path d="M202 140 Q204 114 220 114 Q236 114 238 140 Z" fill={GREEN} />
        <circle cx="258" cy="98" r="12" fill={CLAY} /><path d="M240 140 Q242 114 258 114 Q274 114 276 140 Z" fill={SUN} />
        <path d="M200 86 L220 77 L240 86 L220 95 Z M238 86 L258 77 L278 86 L258 95 Z" fill={INK} />
        <path d="M218 262 V216 H262 V262 M208 216 H272" {...LINE} fill={PAPER} /><path d="M228 190 H252 V198 Q252 210 240 210 Q228 210 228 198 Z M240 210 V216" fill={SUN} stroke={INK} strokeWidth="2.5" />
      </>
    ),
  },
  preferences: {
    background: "var(--scene-sky)", pose: "think", x: 160,
    behind: (
      <>
        <circle cx="62" cy="74" r="25" fill={SUN} /><path d="M62 36 V28 M62 120 V112 M24 74 H16 M108 74 H100 M35 47 L29 41 M95 107 L89 101 M35 101 L29 107 M95 41 L89 47" stroke={SUN} strokeWidth="5" strokeLinecap="round" />
        <Cloud x={232} y={86} /><path d="M246 98 V110 M240 101 L252 107 M252 101 L240 107 M272 98 V110 M266 101 L278 107 M278 101 L266 107" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
        <path d="M28 262 V202 H50 V262 M50 262 V178 H78 V262 M78 262 V214 H98 V262" fill={CLAY} /><path d="M59 192 H69 M59 208 H69 M59 224 H69 M36 216 H42 M36 232 H42 M85 228 H91" stroke={PAPER} strokeWidth="4" />
        <path d="M262 262 V232 M288 262 V240" stroke={CLAY} strokeWidth="6" /><path d="M262 168 L286 234 H238 Z M288 196 L306 242 H270 Z" fill={GREEN} />
      </>
    ),
  },
  search: {
    background: "var(--scene-leaf)", pose: "look", x: 132,
    behind: (
      <>
        <Campus x={250} y={262} scale={0.8} /><Cloud x={30} y={86} scale={0.85} /><Pin x={62} y={230} color={GREEN} /><Pin x={250} y={172} /><Spark x={76} y={150} r={10} />
      </>
    ),
    front: <g transform="translate(40 -172) rotate(18)"><circle r="21" fill={SKY} fillOpacity="0.55" stroke={INK} strokeWidth="5" /><path d="M0 22 V46" stroke={INK} strokeWidth="8" strokeLinecap="round" /></g>,
  },
  celebrate: {
    background: "var(--scene-sand)", pose: "cheer",
    behind: (
      <>
        {[[44, 70, SUN], [84, 44, CLAY], [122, 30, GREEN], [206, 30, CLAY], [246, 56, SUN], [284, 92, GREEN], [40, 142, CLAY], [284, 158, SUN]].map(([x, y, color], i) => (
          <rect key={i} x={x as number} y={y as number} width="11" height="6" rx="2" fill={color as string} transform={`rotate(${i * 41} ${x} ${y})`} />
        ))}
        <Spark x={62} y={104} r={12} /><Spark x={262} y={122} r={12} color={CLAY} />
      </>
    ),
  },
  early: {
    background: "var(--scene-sky)", pose: "wave", x: 130,
    behind: (
      <>
        <circle cx="244" cy="96" r="36" fill={PAPER} stroke={INK} strokeWidth="4" /><path d="M244 96 V74 M244 96 L260 104" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d="M238 262 V218" stroke={GREEN} strokeWidth="6" strokeLinecap="round" /><path d="M238 234 Q214 232 212 210 Q236 210 238 234 Z M238 226 Q260 222 264 202 Q240 202 238 226 Z" fill={GREEN} />
      </>
    ),
  },
};

export default function KaiScene({ scene, className, smiling, bare = false, background: otherBackground }: {
  scene: Scene; className?: string; smiling?: boolean; /** Just Kai, without the props behind. */ bare?: boolean; background?: string;
}) {
  const { background, pose, x = 160, behind, front } = SCENES[scene];
  return (
    <svg viewBox="0 0 320 300" className={className} aria-hidden="true" preserveAspectRatio="xMidYMax slice" style={{ background: otherBackground ?? background, transition: "background-color 300ms ease" }}>
      <rect y="262" width="320" height="60" fill={GREEN} opacity="0.16" />
      {!bare && behind}
      <g transform={`translate(${x} 268)`}><KaiFigure pose={pose} smiling={smiling} front={front} /></g>
    </svg>
  );
}
