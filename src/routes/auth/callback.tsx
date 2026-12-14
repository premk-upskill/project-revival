import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Verifying your email — TRADEOFF" },
      { name: "description", content: "Confirm your TRADEOFF account email." },
      { property: "og:title", content: "Confirm your email — TRADEOFF" },
      { property: "og:description", content: "Confirm your TRADEOFF account email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function confirm() {
      try {
        const url = new URL(window.location.href);
        const hash = new URLSearchParams(url.hash.slice(1));
        const errorDescription =
          url.searchParams.get("error_description") ?? hash.get("error_description");
        if (errorDescription)
          throw new Error(
            "This confirmation link has expired or is invalid. Request another from the signup page.",
          );
        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash) {
          if (type !== "signup" && type !== "email")
            throw new Error("Unsupported confirmation link.");
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) throw error;
        }
        // getSession waits for the client's automatic hash-token processing.
        await supabase.auth.getSession();
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user?.email_confirmed_at)
          throw new Error(
            "This confirmation link is invalid or expired. Request another from the signup page.",
          );
        if (active) {
          window.history.replaceState(null, "", "/auth/callback");
          toast.success("Email verified! Welcome to TRADEOFF.");
          navigate({ to: "/dashboard", replace: true });
        }
      } catch (error) {
        if (active)
          setFailed(
            error instanceof Error
              ? error.message
              : "Email confirmation failed. Please request another link.",
          );
      }
    }
    void confirm();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      {failed ? (
        <>
          <h1 className="text-2xl font-bold">Verification failed</h1>
          <p className="max-w-sm text-muted-foreground">{failed}</p>
          <button
            className="font-semibold text-primary hover:underline"
            onClick={() => navigate({ to: "/register" })}
          >
            Request a new confirmation email
          </button>
          <button
            className="font-semibold text-primary hover:underline"
            onClick={() => navigate({ to: "/login", search: {} })}
          >
            Go to log in
          </button>
        </>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">
            Verifying your email and activating your TRADEOFF account...
          </p>
        </>
      )}
    </main>
  );
}
