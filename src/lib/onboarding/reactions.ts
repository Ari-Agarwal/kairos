import { type Draft, type DraftKey, isUnderclassman, toNumber } from "./draft";
import { suggestMajors } from "./majors";

const last = (items: string[]) => items[items.length - 1];

// What Kai says back to an answer. Null means nothing worth saying, and the
// step's own line stays.
export function reactTo(key: DraftKey, draft: Draft): string | null {
  const value = draft[key];
  if (value.length === 0) return null;
  const under = isUnderclassman(draft);
  switch (key) {
    case "fullName": return `Good to meet you, ${draft.fullName.trim().split(/\s+/)[0].slice(0, 30)}.`;
    case "grade": return {
      Freshman: "Four years ahead of you. Plenty of time to try things.", Sophomore: "Good timing. This is the year to find out what you like.",
      Junior: "Big year. Let's get you a list.", Senior: "Nearly there. Let's make this quick.",
    }[draft.grade] ?? null;
    case "interests": case "hobbies": {
      const likes = [...draft.interests, ...draft.hobbies];
      const major = suggestMajors(likes)[0];
      if (likes.length < 2 || !major) return `${last(draft[key])}. Nice. What else?`;
      return `${likes[0]} and ${last(likes)}? That could lead to ${major === "Visual/Performing Arts" ? "the arts" : major.replace(" (general)", "")}.`;
    }
    case "sports": return `${last(draft.sports)}! Sticking with a team counts for a lot.`;
    case "activities": return `${last(draft.activities)}. That's going on your profile.`;
    case "interestsNote": return "That's a good thread. Hold on to it, it could be an essay one day.";
    case "knowsMajor": return draft.knowsMajor === "no" ? "No problem. Let's look around." : "Great. Tell me more.";
    case "field": return draft.field === "stem" ? "Lab coats and late-night debugging. Got it." : "Big questions and good stories. Got it.";
    case "majors": return draft.majors.length === 1 ? `${draft.majors[0].replace(" (general)", "")}. Good pick.` : `${draft.majors.length} ideas is a healthy number.`;
    case "unweightedGpa": {
      const gpa = toNumber(draft.unweightedGpa);
      if (gpa === null || gpa > 4 || gpa < 0.1) return null;
      if (gpa >= 3.8) return "Wow. That opens a lot of doors.";
      if (gpa >= 3) return "That's solid. We can work with that.";
      return under ? "You've got time to move that, and I'll help." : "Thanks for being straight with me. There are good colleges for you.";
    }
    case "apCount": return draft.apCount.trim() === "0" ? "That's fine. Plenty of students have none." : under ? "That's real work." : "That's real work. It counts a little in your odds.";
    case "sat": case "act": return "Got it. You can play with this number once you see your list.";
    case "goal": return "Love it. That's now the first step on your timeline.";
    case "comfort": return { none: "Then we start fresh. That's the fun way.", some: "A few ideas is a good start.", sure: "Confident. Let's check your odds." }[draft.comfort] ?? null;
    case "legacy": return "Noted. It can help a little at private colleges.";
    case "considering": return "I'll put those on your list.";
    case "weather": return { warm: "Packing sunglasses.", mild: "No extremes. Sensible.", seasons: "Sweater weather, then.", snowy: "Packing a very big coat." }[draft.weather] ?? null;
    case "regions": return draft.regions.length === 4 ? "Anywhere it is. I like the spirit." : `The ${draft.regions.join(" or the ")}. Good choice.`;
    case "sizes": return last(draft.sizes) === "Small" ? "Small means professors who know your name." : last(draft.sizes) === "Large" ? "Large means there's always something going on." : "Medium. The best of both.";
    case "settings": return { Urban: "City life. There's always somewhere to eat.", Suburban: "Quiet campus, city close enough.", Rural: "Lots of sky. Good for thinking." }[last(draft.settings)] ?? null;
    case "costMatters": return draft.costMatters === "yes" ? "Smart. I'll favor colleges that cost families less." : "Okay, I won't rank by price.";
    default: return null;
  }
}
