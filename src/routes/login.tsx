import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/auth/Field";
import { supabase } from "@/integrations/supabase/client";
import { loginSchema } from "@/lib/auth-schemas";
import { safeRedirect } from "@/lib/auth";
import { resetDemo, switchDemoPersona, type PersonaId } from "@/lib/mock-data";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" ? { redirect: s["redirect"] } : {},
  head: () => ({
    meta: [
      { title: "Log in — TRADEOFF" },
      { name: "description", content: "Log in to TRADEOFF to continue exchanging skills." },
      { property: "og:title", content: "Log in — TRADEOFF" },
      { property: "og:description", content: "Log in to TRADEOFF to continue exchanging skills." },
    ],
  }),
  component: LoginPage,
});

type Errors = Partial<Record<"email" | "password" | "form", string>>;

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) as Errors);
      return;
    }
    setErrors({});
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      const msg = /confirm/i.test(error.message)
        ? "Please confirm your email first — check your inbox."
        : "Incorrect email or password.";
      setErrors({ form: msg });
      return;
    }
    toast.success("Welcome back!");
    navigate({ to: safeRedirect(redirect), replace: true });
  }

  // 1-Click Demo Account Login
  async function handleDemoLogin(personaId: PersonaId) {
    setDemoBusy(true);
    setErrors({});
    resetDemo();
    switchDemoPersona(personaId);
    localStorage.setItem("tradeoff-demo-mode", "on");
    window.dispatchEvent(new Event("tradeoff-demo-change"));
    setDemoBusy(false);
    toast.success("Demo mode is ready. Your data stays in this browser.");
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue trading skills."
      footer={
        <>
          New to TRADEOFF?{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {/* Quick Demo Login Box */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            Testing or College Viva Evaluation?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {([["demo-learner", "Alex Morgan", "Learner"], ["demo-teacher", "Jamie Chen", "Teacher"]] as [PersonaId, string, string][]).map(([id, name, role]) => (
              <Button key={id} type="button" variant="outline" className="border-primary/30 text-primary hover:bg-primary hover:text-white transition font-medium" disabled={busy || demoBusy} onClick={() => handleDemoLogin(id)}>
                {demoBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4 text-primary" />}
                {name}<span className="ml-1 text-xs opacity-75">{role}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-border"></div>
          <span className="flex-shrink mx-3 text-xs uppercase tracking-wider text-muted-foreground">
            Or with email
          </span>
          <div className="flex-grow border-t border-border"></div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
          <Field id="password" label="Password" type="password" autoComplete="current-password" error={errors.password} />
          {errors.form && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errors.form}
            </p>
          )}
          <Button type="submit" className="h-11 w-full" disabled={busy || demoBusy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Log in
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
