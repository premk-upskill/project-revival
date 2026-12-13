import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Coins, GraduationCap, Sparkles, Star, BookOpen, ArrowRight, UserCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth, useProfile } from "@/lib/auth";
import { fetchUserSkills } from "@/lib/skills";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — TRADEOFF" },
      { name: "description", content: "Your TRADEOFF dashboard." },
      { property: "og:title", content: "Dashboard — TRADEOFF" },
      { property: "og:description", content: "Your TRADEOFF dashboard." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading, error } = useProfile();

  const { data: userSkills = [] } = useQuery({
    queryKey: ["userSkills", user?.id],
    queryFn: () => (user ? fetchUserSkills(user.id) : []),
    enabled: !!user,
  });

  if (error) {
    return <p className="mx-auto max-w-6xl px-6 py-10 text-destructive">Couldn't load your profile. Please refresh.</p>;
  }

  const first = profile?.full_name?.split(" ")[0];
  const teachSkills = userSkills.filter((s) => s.type === "teach");
  const learnSkills = userSkills.filter((s) => s.type === "learn");

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          {isLoading ? (
            <Skeleton className="h-9 w-64" />
          ) : (
            <h1 className="text-3xl font-extrabold text-foreground">Hi{first ? `, ${first}` : ""} 👋</h1>
          )}
          <p className="mt-1 text-muted-foreground">Manage your skill exchange portfolio and credit balance.</p>
        </div>
        <Button asChild>
          <Link to="/profile">
            <UserCheck className="mr-2 h-4 w-4" /> Edit Profile & Skills
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<Coins className="h-5 w-5" />} label="TO Credits" value={profile?.to_credits} loading={isLoading} accent />
        <Stat
          icon={<Star className="h-5 w-5" />}
          label="Rating"
          value={profile ? (profile.rating_count ? Number(profile.rating_avg).toFixed(1) : "—") : undefined}
          hint={profile ? `${profile.rating_count} reviews` : ""}
          loading={isLoading}
        />
        <Stat icon={<GraduationCap className="h-5 w-5" />} label="Sessions" value={0} hint="None yet" loading={isLoading} />
      </div>

      {/* Skills Summary Section */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4">
            <div className="flex items-center gap-2 font-bold">
              <GraduationCap className="h-5 w-5 text-primary" />
              <span>Skills You Teach</span>
            </div>
            <Badge variant="outline">{teachSkills.length}</Badge>
          </div>
          {teachSkills.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-sm text-muted-foreground">You haven't listed any teaching skills yet.</p>
              <Button variant="link" size="sm" asChild className="mt-1 text-primary">
                <Link to="/profile">Add a skill you teach</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {teachSkills.map((s) => (
                <span key={s.id} className="inline-flex items-center rounded-lg bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {s.skills.name} • {s.proficiency}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4">
            <div className="flex items-center gap-2 font-bold">
              <BookOpen className="h-5 w-5 text-primary" />
              <span>Skills You Want to Learn</span>
            </div>
            <Badge variant="outline">{learnSkills.length}</Badge>
          </div>
          {learnSkills.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-sm text-muted-foreground">You haven't listed any learning goals yet.</p>
              <Button variant="link" size="sm" asChild className="mt-1 text-primary">
                <Link to="/profile">Add skills you want to learn</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {learnSkills.map((s) => (
                <span key={s.id} className="inline-flex items-center rounded-lg bg-secondary px-3 py-1 text-xs font-semibold text-foreground">
                  {s.skills.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

            <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-border bg-card p-8 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-soft text-primary">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-lg font-bold">Discover Your Reciprocal Matches</h2>
            <p className="text-sm text-muted-foreground">
              Our matching engine connects your skills with complementary teachers and learners in the network.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link to="/matches">
            View Matches <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </section>

      
    </main>
  );
}

function Stat({ icon, label, value, hint, loading, accent }: {
  icon: ReactNode; label: string; value?: number | string | undefined; hint?: string | undefined; loading: boolean; accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className={`mb-4 grid h-10 w-10 place-items-center rounded-lg ${accent ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>{icon}</div>
      <p className="text-sm text-muted-foreground">{label}</p>
      {loading ? <Skeleton className="mt-1 h-8 w-16" /> : <p className="font-display text-3xl font-extrabold">{value ?? "—"}</p>}
      {hint && !loading && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
