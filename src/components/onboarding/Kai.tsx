// Kai, the Kairos helper, drawn in code so the sweater follows the student's
// accent color. The lock of hair is the point of the character: in the Greek
// story, Kairos (the right moment) could only be caught by his forelock as he
// came toward you. Kai turns up early so you don't miss it.

export type Pose = "wave" | "hold" | "think" | "point" | "cheer" | "look";

interface Arm {
  path: string;
  hand: [number, number];
}

const ARMS: Record<Pose, { left: Arm; right: Arm }> = {
  wave: { left: { path: "M-21 -108 Q-44 -92 -38 -68", hand: [-37, -62] }, right: { path: "M21 -108 Q52 -116 58 -150", hand: [59, -158] } },
  hold: { left: { path: "M-21 -108 Q-44 -88 -18 -76", hand: [-14, -75] }, right: { path: "M21 -108 Q44 -88 18 -76", hand: [14, -75] } },
  think: { left: { path: "M-21 -108 Q-44 -88 -12 -80", hand: [-6, -80] }, right: { path: "M21 -108 Q50 -96 30 -126", hand: [27, -132] } },
  point: { left: { path: "M-21 -108 Q-42 -92 -36 -68", hand: [-35, -62] }, right: { path: "M21 -108 Q46 -106 66 -118", hand: [73, -121] } },
  cheer: { left: { path: "M-21 -108 Q-52 -118 -56 -152", hand: [-57, -160] }, right: { path: "M21 -108 Q52 -118 56 -152", hand: [57, -160] } },
  look: { left: { path: "M-21 -108 Q-42 -92 -36 -68", hand: [-35, -62] }, right: { path: "M21 -108 Q56 -112 40 -152", hand: [38, -158] } },
};

function ArmShape({ arm, className }: { arm: Arm; className?: string }) {
  return (
    <g className={className} style={className ? { transformOrigin: "21px -108px" } : undefined}>
      <path d={arm.path} stroke="var(--primary)" strokeWidth="15" strokeLinecap="round" fill="none" />
      <circle cx={arm.hand[0]} cy={arm.hand[1]} r="8.5" fill="var(--scene-skin)" />
    </g>
  );
}

/** Kai standing with feet at (0, 0), about 235 units tall. Use inside an svg. */
export function KaiFigure({ pose, front, smiling = false }: { pose: Pose; front?: React.ReactNode; smiling?: boolean }) {
  const arms = ARMS[pose];
  const happy = smiling || pose === "cheer" || pose === "wave";
  return (
    <g>
      <ellipse cx="0" cy="1" rx="44" ry="6" fill="var(--scene-ink)" opacity="0.12" />
      <path d="M-11 -58 V-6 M11 -58 V-6" stroke="var(--scene-ink)" strokeWidth="15" strokeLinecap="round" />
      <path d="M-22 1 Q-22 -11 -10 -11 H-4 V1 Z M22 1 Q22 -11 10 -11 H4 V1 Z" fill="var(--card)" stroke="var(--scene-ink)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-28 -52 V-98 Q-28 -124 0 -124 Q28 -124 28 -98 V-52 Q0 -44 -28 -52 Z" fill="var(--primary)" />
      <path d="M-28 -60 Q0 -52 28 -60" stroke="var(--primary-deep)" strokeWidth="3" fill="none" opacity="0.5" />
      <path d="M-14 -121 Q0 -106 14 -121" stroke="var(--scene-sun)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <ArmShape arm={arms.left} />
      <circle cx="-41" cy="-162" r="8" fill="var(--scene-skin)" />
      <circle cx="41" cy="-162" r="8" fill="var(--scene-skin)" />
      <ellipse cx="0" cy="-163" rx="41" ry="42" fill="var(--scene-skin)" />
      <path
        d="M-41 -168 C-42 -198 -20 -211 2 -209 C27 -208 43 -191 41 -167 C36 -178 30 -184 20 -186 C6 -180 -16 -182 -27 -188 C-34 -184 -39 -178 -41 -168 Z"
        fill="var(--scene-ink)"
      />
      {/* The forelock */}
      <path
        d="M-16 -204 C-22 -234 14 -250 30 -232 C41 -219 28 -205 18 -211 C24 -214 24 -222 16 -223 C4 -224 2 -208 12 -198 Z"
        fill="var(--scene-ink)"
      />
      <g className="kai-blink" fill="var(--scene-ink)">
        <ellipse cx="-14" cy="-161" rx="4" ry="5" />
        <ellipse cx="14" cy="-161" rx="4" ry="5" />
      </g>
      <circle cx="-25" cy="-149" r="6" fill="var(--scene-clay)" opacity="0.45" />
      <circle cx="25" cy="-149" r="6" fill="var(--scene-clay)" opacity="0.45" />
      {happy ? (
        <path d="M-12 -147 Q0 -130 12 -147 Z" fill="var(--card)" stroke="var(--scene-ink)" strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d={pose === "think" ? "M-6 -142 Q2 -146 9 -142" : "M-10 -146 Q0 -136 10 -146"} stroke="var(--scene-ink)" strokeWidth="3" strokeLinecap="round" fill="none" />
      )}
      {front}
      <ArmShape arm={arms.right} className={pose === "wave" ? "kai-wave" : undefined} />
    </g>
  );
}

/** Just Kai's face, for chat bubbles. */
export function KaiFace({ className }: { className?: string }) {
  return (
    <svg viewBox="-52 -252 104 134" className={className} aria-hidden="true">
      <KaiFigure pose="hold" />
    </svg>
  );
}
