import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { activeDemoPersona, isDemoMode, readDemo } from "@/lib/mock-data";

export type Profile = Tables<"profiles">;

type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

const AuthContext = createContext<AuthState>({ session: null, user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, user: null, loading: true });

  useEffect(() => {
    const syncDemo = () => {
      if (!isDemoMode()) return;
      const profile = readDemo().profile;
      const demoUser = {
        id: activeDemoPersona(),
        email: profile.email,
        app_metadata: {},
        user_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString(),
      } as User;
      setState({ session: null, user: demoUser, loading: false });
    };
    if (isDemoMode()) {
      syncDemo();
      window.addEventListener("tradeoff-demo-change", syncDemo);
      return () => window.removeEventListener("tradeoff-demo-change", syncDemo);
    }
    window.addEventListener("tradeoff-demo-change", syncDemo);
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isDemoMode()) {
        syncDemo();
        return;
      }
      setState({ session, user: session?.user ?? null, loading: false });
    });
    supabase.auth.getSession().then(({ data }) => {
      if (isDemoMode()) {
        syncDemo();
        return;
      }
      setState({ session: data.session, user: data.session?.user ?? null, loading: false });
    });
    return () => {
      window.removeEventListener("tradeoff-demo-change", syncDemo);
      sub.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (isDemoMode()) return readDemo().profile;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Only allow same-origin relative paths as post-login redirect targets. */
export function safeRedirect(path: unknown): string {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//"))
    return "/dashboard";
  return path;
}
