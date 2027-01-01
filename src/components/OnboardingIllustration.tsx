// Line art for the major-finder quiz on Career Path. Drawn inline so it uses
// the palette tokens. Onboarding itself uses components/onboarding/KaiScene.
const STROKE = "var(--border)";
const ACCENT = "var(--primary)";
const DIM = "var(--text-gray)";

export function CareerQuizArt() {
  // A signpost with branching arrows -- narrowing down an undecided major
  // means picking a direction among several, not answering a form question.
  return (
    <svg viewBox="0 0 160 80" className="w-full h-16" fill="none" aria-hidden="true">
      <line x1="80" y1="18" x2="80" y2="66" stroke={STROKE} strokeWidth="1.5" />
      <path d="M80 26 H120 L112 34 L120 42 H80" stroke={ACCENT} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M80 40 H48 L56 32 M48 40 L56 48" stroke={DIM} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="80" cy="70" r="4" stroke={STROKE} strokeWidth="1.5" />
    </svg>
  );
}
