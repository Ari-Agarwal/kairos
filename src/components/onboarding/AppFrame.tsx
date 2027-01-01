import { Award, BookOpen, CalendarClock, Home, PenLine, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { label: "Home", icon: Home }, { label: "Matches", icon: Target }, { label: "Timeline", icon: CalendarClock },
  { label: "Scholarships", icon: Award }, { label: "Narrative Builder", icon: BookOpen }, { label: "Essay", icon: PenLine },
];

/** A look at the real app around onboarding content. The sidebar is a picture, not navigation. */
export default function AppFrame({ active, children }: { active: "Home" | "Matches" | "Timeline"; children: React.ReactNode }) {
  return (
    <div className="flex overflow-hidden rounded-2xl border border-border bg-card">
      <div aria-hidden="true" className="hidden w-52 shrink-0 border-r border-border bg-bg p-4 md:block">
        <p className="mb-5 px-3 font-serif text-lg text-primary">Kairos</p>
        {ITEMS.map(({ label, icon: Icon }) => (
          <p key={label} className={cn("mb-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm", label === active ? "bg-amber-tint font-medium text-primary" : "text-text-gray")}>
            <Icon className="size-4" /> {label}
          </p>
        ))}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
