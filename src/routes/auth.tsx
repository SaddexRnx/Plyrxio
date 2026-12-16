import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/landing/Logo";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signin" | "signup" } => ({
    mode: (s.mode as string) === "signup" ? "signup" : "signin",
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Plyrxio AI Media Player" },
      {
        name: "description",
        content:
          "Sign in to Plyrxio or start a free 24-hour trial to get your personal encrypted embed link for the AI media player.",
      },
      { property: "og:title", content: "Sign in — Plyrxio AI Media Player" },
      {
        property: "og:description",
        content:
          "Sign in to Plyrxio or start a free 24-hour trial to get your personal encrypted embed link.",
      },
      { property: "og:url", content: `${SITE_URL}/auth` },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/auth` }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode: initial } = Route.useSearch();
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(initial ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) nav({ to: "/dashboard", replace: true });
    });
  }, [nav]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/dashboard" },
        });
        if (error) throw error;
        toast.success("Account created — check your inbox to confirm.");
        // If auto-confirm is on, session is set; otherwise wait for email confirm.
        const { data } = await supabase.auth.getUser();
        if (data.user) nav({ to: "/dashboard", replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav({ to: "/dashboard", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  };

  const signInGoogle = async () => {
    setBusy(true);
    try {
      // Off Lovable, turn on Google in your Supabase project and set
      // VITE_GOOGLE_LOGIN=supabase to sign in through it directly.
      if (import.meta.env.VITE_GOOGLE_LOGIN === "supabase") {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin + "/dashboard" },
        });
        if (error) throw error;
        return;
      }
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/dashboard",
      });
      if (result.error) throw new Error(String(result.error));
      if (result.redirected) return;
      nav({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[oklch(0.11_0_0)] text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Link to="/">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto flex max-w-md flex-col px-5 pt-10">
        <h1 className="text-2xl font-semibold">
          {mode === "signup" ? "Start your free trial" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-white/60">
          {mode === "signup"
            ? "24 hours, no card. Get a personal embed link instantly."
            : "Sign in to your Plyrxio dashboard."}
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={signInGoogle}
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white text-black text-sm font-medium hover:bg-white/90 disabled:opacity-50"
        >
          Continue with Google
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-white/40">
          <div className="h-px flex-1 bg-white/10" /> or email{" "}
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm placeholder:text-white/30 focus:border-white/30 focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6)"
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm placeholder:text-white/30 focus:border-white/30 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-white px-3 py-2.5 text-sm font-medium text-black hover:bg-white/90 disabled:opacity-50"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account & start trial" : "Sign in"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
          className="mt-4 text-center text-xs text-white/60 hover:text-white"
        >
          {mode === "signup" ? "Already have an account? Sign in" : "New here? Start a free trial"}
        </button>
      </main>
    </div>
  );
}
