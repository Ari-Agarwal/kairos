"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Eye, EyeOff } from "lucide-react";
import KaiScene from "@/components/onboarding/KaiScene";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { type Draft, isUnderclassman, toNumber } from "@/lib/onboarding/draft";
import { firstName, MIN_AGE } from "@/lib/onboarding/flow";
import { NEW_SESSION, parseSession, readRaw } from "@/lib/onboarding/storage";
import { createClient } from "@/lib/supabase/client";

const unchanging = () => () => {};

/** What signing up keeps, in the student's own numbers. */
function saving(draft: Draft, count: number): string {
  const picks = draft.picks.length;
  if (isUnderclassman(draft)) return `${count > 0 ? `${count} steps` : "Your plan"}${picks > 0 ? `, ${picks} already done,` : ""} and everything you told Kai.`;
  return `${count > 0 ? `${count} colleges` : "Your colleges"}${picks > 0 ? `, ${picks} ${picks === 1 ? "favorite" : "favorites"},` : ""} and everything you told Kai.`;
}

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();
  // Answers from onboarding live in the browser, which the server can't see.
  const raw = useSyncExternalStore(unchanging, readRaw, () => null);
  const session = useMemo(() => parseSession(raw) ?? NEW_SESSION, [raw]);
  const { draft, finished } = session;
  const knownName = finished && draft.fullName.trim() !== "";
  const knownAge = finished && (toNumber(draft.age) ?? 0) >= MIN_AGE;
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resent, setResent] = useState<"idle" | "sending" | "sent">("idle");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "azure" | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  function humanizeAuthError(message: string): string {
    const msg = message.toLowerCase();
    if (msg.includes("user already registered") || msg.includes("already been registered"))
      return "An account with this email already exists. Try logging in instead.";
    if (msg.includes("password should be at least"))
      return "Password must be at least 6 characters.";
    if (msg.includes("invalid email"))
      return "Please enter a valid email address.";
    if (msg.includes("too many requests") || msg.includes("rate limit"))
      return "Too many attempts. Please wait a few minutes and try again.";
    if (msg.includes("failed to fetch") || msg.includes("load failed") || msg.includes("networkerror"))
      return "We couldn't reach the server. Check your connection, then try again. Your answers are safe.";
    return message;
  }

  function showError(message: string) {
    setError(message);
    setErrorKey((k) => k + 1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!knownAge && !ageConfirmed) return showError("Please confirm you are 14 years of age or older.");
    track("signup_submitted", { method: "email", from_onboarding: finished });
    setLoading(true);
    setError(null);
    try {
      // App-level stand-in for Supabase's Pro-only "Leaked Password
      // Protection" toggle -- checks against HaveIBeenPwned before creating
      // the account. Fails open (lets signup proceed) if the check itself
      // errors, so a HIBP outage never blocks a legitimate signup.
      try {
        const checkRes = await fetch("/api/auth/check-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        });
        if (checkRes.ok) {
          const { pwned } = await checkRes.json();
          if (pwned) {
            showError(
              "This password has appeared in a known data breach, please choose a different one."
            );
            return;
          }
        }
      } catch (checkErr) {
        console.error("Pwned-password check failed, proceeding with signup:", checkErr);
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: knownName ? draft.fullName.trim() : fullName },
          // Without this, Supabase falls back to the project's default Site
          // URL for the confirmation email link, wrong host entirely when
          // testing through a tunnel/reverse proxy instead of on localhost.
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        showError(humanizeAuthError(error.message));
        return;
      }
      track("signup_succeeded", { method: "email", from_onboarding: finished });
      if (!data.session) {
        setConfirmationSent(true);
        return;
      }
      router.push("/onboarding");
    } catch (err) {
      console.error("Signup failed:", err);
      showError(err instanceof Error ? humanizeAuthError(err.message) : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "azure") {
    if (!knownAge && !ageConfirmed) {
      showError("Please confirm you are 14 years of age or older.");
      return;
    }
    track("signup_submitted", { method: provider, from_onboarding: finished });
    setError(null);
    setOauthLoading(provider);
    // signInWithOAuth doesn't redirect the browser itself in this SDK/config, // it just returns the authorize URL, so we have to navigate to it ourselves.
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setOauthLoading(null);
      showError(humanizeAuthError(error.message));
      return;
    }
    if (data.url) {
      window.location.href = data.url;
    }
  }

  async function resend() {
    setResent("sending");
    setError(null);
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
    setResent(error ? "idle" : "sent");
    if (error) showError(humanizeAuthError(error.message));
  }

  if (confirmationSent) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm text-center"
        >
          <Link href="/" className="block mb-6">
            <h1 className="font-serif text-3xl text-text">Kairos</h1>
          </Link>
          <div className="bg-card border border-border rounded-2xl p-6">
            <p className="text-text font-medium mb-2">Check your email</p>
            <p className="text-text-gray text-sm leading-relaxed">
              We sent a confirmation link to <span className="text-text">{email}</span>. Click
              it on this device, so the answers you gave us come with you.
            </p>
            <p className="mt-4 text-sm text-text-gray">Nothing after a minute? Check your spam folder.</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" onClick={resend} disabled={resent !== "idle"}>{resent === "sent" ? "Sent again" : resent === "sending" ? "Sending..." : "Send it again"}</Button>
              <Button type="button" variant="ghost" onClick={() => { setConfirmationSent(false); setResent("idle"); setError(null); }}>Use another email</Button>
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-red">{error}</p>}
          </div>
          <p className="text-center text-text-gray text-sm mt-4">
            Already confirmed?{" "}
            <Link href="/login" className="text-primary hover:text-primary-hover">
              Log in
            </Link>
          </p>
        </motion.div>
      </div>
    );
  }

  const first = firstName(draft);
  const underclass = isUnderclassman(draft);
  const noun = underclass ? "timeline" : "list";
  const input = "w-full rounded-xl bg-bg border border-border px-4 py-2.5 text-text outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary transition-colors";

  return (
    <div className="flex-1 flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-6 block text-center font-serif text-xl text-primary">Kairos</Link>
        {finished ? (
          <div className="mb-6 flex items-center gap-4">
            <KaiScene scene="celebrate" className="aspect-square w-20 shrink-0 rounded-2xl" />
            <div className="min-w-0">
              <h1 className="text-balance break-words font-serif text-2xl leading-tight text-text">{first ? `${first}, let's` : "Let's"} save your {noun}</h1>
              <p className="mt-1.5 text-sm text-text-gray">{saving(draft, session.resultCount)}</p>
            </div>
          </div>
        ) : (
          <div className="mb-6 text-center">
            <h1 className="font-serif text-2xl text-text">Create your free account</h1>
            <p className="mt-1.5 text-sm text-text-gray">
              Not sure yet? <Link href="/onboarding" className="text-primary hover:underline">See your results first</Link>, no account needed.
            </p>
          </div>
        )}

        {!knownAge && (
          <label className="mb-4 flex items-start gap-2 text-sm text-text-gray">
            <input type="checkbox" checked={ageConfirmed} onChange={(e) => { setAgeConfirmed(e.target.checked); setError(null); }} className="mt-0.5 size-4 accent-primary" />
            I confirm I am 14 years of age or older.
          </label>
        )}
        <div className="space-y-2">
          <Button type="button" size="lg" onClick={() => handleOAuth("google")} disabled={oauthLoading !== null} className="w-full">
            {oauthLoading === "google" ? "Redirecting..." : "Continue with Google"}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => handleOAuth("azure")} disabled={oauthLoading !== null} className="w-full">
            {oauthLoading === "azure" ? "Redirecting..." : "Continue with Microsoft"}
          </Button>
        </div>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-sm text-text-gray">or use your email</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
          {!knownName && (
            <div>
              <label htmlFor="signup-name" className="mb-1 block text-sm text-text-gray">Full Name</label>
              <input id="signup-name" type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
            </div>
          )}
          <div>
            <label htmlFor="signup-email" className="mb-1 block text-sm text-text-gray">Email</label>
            <input id="signup-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="signup-password" className="mb-1 block text-sm text-text-gray">Password</label>
            <div className="relative">
              <input
                id="signup-password" type={showPassword ? "text" : "password"} required minLength={6} autoComplete="new-password" aria-describedby="password-hint"
                value={password} onChange={(e) => setPassword(e.target.value)} className={`${input} pr-12`}
              />
              <button
                type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-text-gray hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
              </button>
            </div>
            <p id="password-hint" className={`mt-1.5 flex items-center gap-1.5 text-sm ${password.length >= 6 ? "text-primary" : "text-text-gray"}`}>
              {password.length >= 6 && <Check className="pop-in size-4" aria-hidden="true" />}At least 6 characters
            </p>
          </div>
          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading ? "Creating account..." : finished ? `Save my ${noun}` : "Sign Up"}
          </Button>
        </form>
        {error && <p key={errorKey} role="alert" className="mt-3 text-sm text-red animate-auth-error">{error}</p>}

        <p className="mt-4 text-center text-sm leading-relaxed text-text-gray">
          It&apos;s free, and you can delete your account any time. By signing up you confirm you&apos;re 14 or older and agree to our{" "}
          <Link href="/terms" className="underline hover:text-text">Terms</Link> and <Link href="/privacy" className="underline hover:text-text">Privacy Policy</Link>.
        </p>
        <p className="mt-4 text-center text-sm text-text-gray">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:text-primary-hover">Log in</Link>
        </p>
      </div>
    </div>
  );
}
