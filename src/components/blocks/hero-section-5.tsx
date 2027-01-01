"use client";
import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Menu, X, ChevronRight } from "lucide-react";
import { useScroll, motion } from "framer-motion";
import { AboutContent } from "@/components/AboutContent";
import KaiScene from "@/components/onboarding/KaiScene";
import { GRADES } from "@/lib/onboarding/draft";

export function HeroSection({ studentCount }: { studentCount: number }) {
  const [view, setView] = React.useState<"home" | "about">("home");

  return (
    <>
      <HeroHeader view={view} onNavigate={setView} />
      <main className="overflow-x-hidden">
        {view === "about" ? (
          <section className="relative min-h-screen bg-bg pt-20">
            <AboutContent showLogo={false} />
          </section>
        ) : (
          <section className="relative min-h-screen overflow-hidden bg-bg">
            <div className="mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-6 pb-12 pt-28 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-12">
              <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
                <h1 className="text-balance font-serif text-5xl text-text md:text-6xl xl:text-7xl">
                  The perfect tool to help you get into college.
                </h1>
                <p className="mt-6 text-balance text-lg leading-relaxed text-text-gray">
                  See which colleges fit you, what to do next and when. Free to start, and you don&apos;t
                  need an account to get your results.
                </p>
                <Button asChild size="lg" className="mt-10 h-14 rounded-full pl-7 pr-5 text-base">
                  <Link href="/onboarding">
                    Get Started
                    <ChevronRight className="ml-1" aria-hidden="true" />
                  </Link>
                </Button>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  <span className="mr-1 text-sm text-text-gray">Or start with your grade:</span>
                  {GRADES.map((grade) => (
                    <Button key={grade} asChild variant="outline" className="h-11 rounded-full bg-card">
                      <Link href={`/onboarding?grade=${grade}`}>{grade}</Link>
                    </Button>
                  ))}
                </div>
                {studentCount > 10 && (
                  <p className="mt-8 text-text-gray">{studentCount.toLocaleString()} students matched so far</p>
                )}
              </div>
              <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                <KaiScene scene="hello" className="aspect-[320/300] w-full rounded-2xl" />
                <p className="absolute left-[56%] top-[8%] whitespace-nowrap rounded-2xl rounded-bl-md bg-card px-3.5 py-2 font-serif text-base text-text shadow-sm sm:px-5 sm:py-3 sm:text-2xl">
                  Hello, I&apos;m Kai
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </>
  );
}

const menuItems: { name: string; view: "about" }[] = [{ name: "About", view: "about" }];

const HeroHeader = ({
  view,
  onNavigate,
}: {
  view: "home" | "about";
  onNavigate: (view: "home" | "about") => void;
}) => {
  const [menuState, setMenuState] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { scrollYProgress } = useScroll();

  React.useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      setScrolled(latest > 0.05);
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  return (
    <header>
      <nav data-state={menuState && "active"} className="group fixed z-20 w-full pt-2">
        <div
          className={cn(
            "mx-auto max-w-7xl rounded-3xl px-6 transition-all duration-300 lg:px-12",
            scrolled && "bg-bg/50 backdrop-blur-2xl"
          )}
        >
          <motion.div
            className={cn(
              "relative flex flex-wrap items-center justify-between gap-6 py-3 duration-200 lg:gap-0 lg:py-6",
              scrolled && "lg:py-4"
            )}
          >
            <div className="flex w-full items-center justify-between gap-12 lg:w-auto">
              <button
                type="button"
                aria-label="home"
                onClick={() => onNavigate("home")}
                className="flex items-center space-x-2"
              >
                <span className="font-serif text-lg text-primary">Kairos</span>
              </button>

              <button
                onClick={() => setMenuState(!menuState)}
                aria-label={menuState ? "Close Menu" : "Open Menu"}
                className="relative z-20 -m-2.5 -mr-4 block cursor-pointer p-2.5 lg:hidden"
              >
                <Menu className="group-data-[state=active]:rotate-180 group-data-[state=active]:scale-0 group-data-[state=active]:opacity-0 m-auto size-6 text-text duration-200" />
                <X className="group-data-[state=active]:rotate-0 group-data-[state=active]:scale-100 group-data-[state=active]:opacity-100 absolute inset-0 m-auto size-6 -rotate-180 scale-0 text-text opacity-0 duration-200" />
              </button>

              <div className="hidden lg:block">
                <ul className="flex gap-8 text-sm">
                  {menuItems.map((item, index) => (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.view)}
                        className={cn(
                          "text-text-gray hover:text-text block duration-150",
                          view === item.view && "text-text"
                        )}
                      >
                        <span>{item.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-card group-data-[state=active]:block lg:group-data-[state=active]:flex mb-6 hidden w-full flex-wrap items-center justify-end space-y-8 rounded-3xl border border-border p-6 md:flex-nowrap lg:m-0 lg:flex lg:w-fit lg:gap-6 lg:space-y-0 lg:border-transparent lg:bg-transparent lg:p-0">
              <div className="lg:hidden">
                <ul className="space-y-6 text-base">
                  {menuItems.map((item, index) => (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item.view);
                          setMenuState(false);
                        }}
                        className={cn(
                          "text-text-gray hover:text-text block duration-150",
                          view === item.view && "text-text"
                        )}
                      >
                        <span>{item.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex w-full flex-col space-y-3 sm:flex-row sm:gap-3 sm:space-y-0 md:w-fit">
                <Button asChild variant="outline" size="sm">
                  <Link href="/login">
                    <span>Log In</span>
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/onboarding">
                    <span>Get Started</span>
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </nav>
    </header>
  );
};
