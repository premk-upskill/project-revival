import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useState, type FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { registerSchema } from "@/lib/auth-schemas";
import { Field } from "@/components/auth/Field";
import { authRedirectUrl } from "@/lib/site-url";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your account — TRADEOFF" },
      { name: "description", content: "Join TRADEOFF and get 5 welcome TO Credits to start learning." },
      { property: "og:title", content: "Create your account — TRADEOFF" },
      { property: "og:description", content: "Join TRADEOFF and get 5 welcome TO Credits to start learning." },
    ],
  }),
  component: RegisterPage,
});

type Errors = Partial<Record<"fullName"|"email"|"password"|"confirmPassword"|"form", string>>;

function RegisterPage() {
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) as Errors);
      return;
    }
    setErrors({});
    setBusy(true);
    const { email, password, fullName } = parsed.data;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: authRedirectUrl(), data: { full_name: fullName } },
    });
    setBusy(false);
    if (error) {
      setErrors({ form: /registered|exists/i.test(error.message) ? "An account with this email already exists." : error.message });
      return;
    }
    // Existing confirmed emails return a user with no identities.
    if (data.user && data.user.identities?.length === 0) {
      setErrors({ form: "An account with this email already exists." });
      return;
    }
    if (data.session) {
      toast.success("Welcome to TRADEOFF!");
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={`We sent a confirmation link to ${sentTo}.`}
        footer={<>Already confirmed? <Link to="/login" className="font-semibold text-primary hover:underline">Log in</Link></>}
      >
        <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          Click the link to activate your account. Your 5 welcome TO Credits are waiting.
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with 5 free TO Credits."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-primary hover:underline">Log in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field id="fullName" label="Full name" autoComplete="name" error={errors.fullName} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors.email} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" error={errors.password} />
        <Field id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" error={errors.confirmPassword} />
        {errors.form && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{errors.form}</p>}
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create account
        </Button>
      </form>
    </AuthShell>
  );
}
