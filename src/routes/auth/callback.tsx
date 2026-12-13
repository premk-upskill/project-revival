import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  head: () => ({ meta: [{ title: "Verifying your email — TRADEOFF" }] }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    let done = false;
    const finish = (ok: boolean, msg?: string) => {
      if (done) return;
      done = true;
      if (ok) {
        toast.success("Email verified! Welcome to TRADEOFF.");
        navigate({ to: "/dashboard", replace: true });
      } else {
        setFailed(msg ?? "This verification link is invalid or has expired.");
      }
    };
    (async () => {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.slice(1));
      const errDesc = url.searchParams.get("error_description") ?? hash.get("error_description");
      if (errDesc) return finish(false, errDesc);
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) return finish(false, error.message);
      } else if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as "signup" | "email" });
        if (error) return finish(false, error.message);
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) return finish(true);
      const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { if (s) { sub.subscription.unsubscribe(); finish(true); } });
      setTimeout(() => { sub.subscription.unsubscribe(); finish(false); }, 6000);
    })();
  }, [navigate]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      {failed ? (
        <>
          <h1 className="text-2xl font-bold">Verification failed</h1>
          <p className="max-w-sm text-muted-foreground">{failed}</p>
          <button className="font-semibold text-primary hover:underline" onClick={() => navigate({ to: "/login", search: {} })}>Go to log in</button>
        </>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verifying your email and activating your TRADEOFF account...</p>
        </>
      )}
    </main>
  );
}
