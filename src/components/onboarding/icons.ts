import {
  Atom, Bike, BookOpen, Briefcase, Brush, Building, Calculator, Camera, ChefHat, CircleDot, Clapperboard, CloudSun, Code, Dumbbell, FlaskConical, Gamepad2, Globe, GraduationCap, Hammer,
  HandHeart, HeartPulse, House, Landmark, Leaf, type LucideIcon, Medal, Megaphone, Mic, MountainSnow, Music, Newspaper, Palette, PawPrint, PenLine, Puzzle, Rocket, Scale, Scroll, Snowflake, Sprout, Sun,
  Timer, Trees, Trophy, Users, Utensils, Video, Volleyball, Waves, Bot,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Animals: PawPrint, Art: Palette, "Building things": Hammer, Business: Briefcase, Coding: Code, Environment: Leaf, Film: Clapperboard, Food: Utensils, Gaming: Gamepad2, "Helping people": HandHeart,
  History: Scroll, "Law and debate": Scale, Math: Calculator, Music: Music, Politics: Landmark, Science: FlaskConical, Space: Rocket, Writing: PenLine,
  Baking: ChefHat, Chess: Puzzle, Drawing: Brush, Hiking: MountainSnow, Photography: Camera, "Playing an instrument": Music, Reading: BookOpen, "Video editing": Video,
  "Baseball/Softball": CircleDot, Basketball: Trophy, "Cross country": Timer, Dance: Music, Football: Trophy, Golf: Medal, Gymnastics: Dumbbell, Lacrosse: Medal, Soccer: Trophy, Swimming: Waves, Tennis: CircleDot, "Track and field": Timer, Volleyball: Volleyball, Wrestling: Dumbbell,
  "Band or orchestra": Music, Debate: Megaphone, Job: Briefcase, "Model UN": Globe, Research: Atom, Robotics: Bot, "Student government": Landmark, Theater: Mic, Tutoring: GraduationCap, Volunteering: HandHeart, "Yearbook or newspaper": Newspaper,
  Small: House, Medium: Building, Large: Users, Urban: Building, Suburban: Bike, Rural: Trees,
  warm: Sun, mild: CloudSun, seasons: Leaf, snowy: Snowflake,
  Biology: Sprout, Chemistry: FlaskConical, "Computer Science": Code, "Engineering (general)": Hammer, "Environmental Science": Leaf, Mathematics: Calculator, "Medicine / Pre-Med": HeartPulse, Nursing: HandHeart,
  Physics: Atom, Psychology: Users, "Public Health": HeartPulse, Economics: Landmark, Education: GraduationCap, English: BookOpen, Finance: Briefcase, "International Relations": Globe, Journalism: Newspaper,
  Philosophy: Puzzle, "Political Science": Megaphone, Sociology: Users, "Visual/Performing Arts": Palette,
};

export const iconFor = (name: string): LucideIcon | undefined => ICONS[name];
/** For things a student typed in themselves. */
export const OWN_ICON = Medal;
