import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Coins,
  GraduationCap,
  Sparkles,
  Star,
  BookOpen,
  ArrowRight,
  Plus,
  Video,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth, useProfile } from "@/lib/auth";
import { fetchUserSkills } from "@/lib/skills";
import { fetchMyRequests } from "@/lib/exchanges";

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
  const { data: requests = [] } = useQuery({
    queryKey: ["requests", user?.id],
    queryFn: fetchMyRequests,
    enabled: !!user,
  });

  if (error) {
    return (
      <p className="mx-auto max-w-6xl px-6 py-10 text-destructive">
        Couldn't load your profile. Please refresh.
      </p>
    );
  }

  const first = profile?.full_name?.split(" ")[0];
  const teachSkills = userSkills.filter((s) => s.type === "teach");
  const learnSkills = userSkills.filter((s) => s.type === "learn");
  const activeExchanges = requests.filter(
    (r) => r.status === "pending" || r.status === "accepted",
  ).length;
  const completionParts = [
    Boolean(profile?.full_name),
    Boolean(profile?.headline),
    Boolean(profile?.bio),
    teachSkills.length > 0,
    learnSkills.length > 0,
  ];
  const profileCompletion = Math.round(
    (completionParts.filter(Boolean).length / completionParts.length) * 100,
  );

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-lg font-bold text-primary">
            {first?.[0]?.toUpperCase() || "T"}
          </div>
          <div>
            {isLoading ? (
              <Skeleton className="h-9 w-64" />
            ) : (
              <h1 className="text-3xl font-bold text-foreground">
                Welcome back{first ? `, ${first}` : ""}
              </h1>
            )}
            <p className="mt-1 text-sm text-muted-foreground">
              Your learning community is ready when you are.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="gap-2 border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-emerald-700 dark:text-emerald-300"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Open to exchanges
          </Badge>
          <Button variant="outline" asChild>
            <Link to="/matches">
              <Sparkles className="mr-2 h-4 w-4" />
              Find Matches
            </Link>
          </Button>
          <Button asChild>
            <Link to="/profile">
              <Plus className="mr-2 h-4 w-4" />
              Add Skill
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<Coins className="h-5 w-5" />}
          label="TO Credits"
          value={profile?.to_credits}
          hint="1 session = 1 credit"
          loading={isLoading}
          accent
        />
        <Stat
          icon={<BookOpen className="h-5 w-5" />}
          label="Skills taught / learned"
          value={`${teachSkills.length} / ${learnSkills.length}`}
          hint="Build your exchange profile"
          loading={isLoading}
        />
        <Stat
          icon={<GraduationCap className="h-5 w-5" />}
          label="Active exchanges"
          value={activeExchanges}
          hint="Pending and in progress"
          loading={false}
        />
        <Stat
          icon={<Star className="h-5 w-5" />}
          label="Community rating"
          value={
            profile
              ? profile.rating_count
                ? Number(profile.rating_avg).toFixed(1)
                : "—"
              : undefined
          }
          hint={profile ? `${profile.rating_count} reviews` : ""}
          loading={isLoading}
        />
      </div>
      <section className="grid gap-5 lg:grid-cols-[1.8fr_1fr]">
        <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Active exchanges</h2>
              <p className="text-sm text-muted-foreground">
                Requests that need your attention or are underway
              </p>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link to="/requests">View all</Link>
            </Button>
          </div>
          {requests.filter((r) => r.status === "pending" || r.status === "accepted").length ===
          0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-7 text-center">
              <p className="text-sm text-muted-foreground">No active exchanges yet.</p>
              <Button size="sm" className="mt-3" asChild>
                <Link to="/matches">Find a match</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {requests
                .filter((r) => r.status === "pending" || r.status === "accepted")
                .slice(0, 3)
                .map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {r.skill?.name || "Skill exchange"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        with{" "}
                        {(r.requester_id === user?.id
                          ? r.provider?.full_name
                          : r.requester?.full_name) || "TRADEOFF member"}
                      </p>
                    </div>
                    {r.status === "accepted" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 px-2 text-xs"
                        asChild
                      >
                        <Link to="/session/$requestId" params={{ requestId: r.id }}>
                          <Video className="h-3 w-3" />
                          Join
                        </Link>
                      </Button>
                    ) : (
                      <Badge variant="outline" className="capitalize">
                        {r.status}
                      </Badge>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Profile strength</h2>
              <p className="text-sm text-muted-foreground">
                A complete profile helps you get matched.
              </p>
            </div>
            <span className="font-display text-xl font-bold">{profileCompletion}%</span>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${profileCompletion}%` }}
            />
          </div>
          <Button variant="link" size="sm" asChild className="mt-3 px-0">
            <Link to="/profile">
              Complete your profile <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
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
              <p className="text-sm text-muted-foreground">
                You haven't listed any teaching skills yet.
              </p>
              <Button variant="link" size="sm" asChild className="mt-1 text-primary">
                <Link to="/profile">Add a skill you teach</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {teachSkills.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center rounded-lg bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                >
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
              <p className="text-sm text-muted-foreground">
                You haven't listed any learning goals yet.
              </p>
              <Button variant="link" size="sm" asChild className="mt-1 text-primary">
                <Link to="/profile">Add skills you want to learn</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-2">
              {learnSkills.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center rounded-lg bg-secondary px-3 py-1 text-xs font-semibold text-foreground"
                >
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
              Our matching engine connects your skills with complementary teachers and learners in
              the network.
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

function Stat({
  icon,
  label,
  value,
  hint,
  loading,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value?: number | string | undefined;
  hint?: string | undefined;
  loading: boolean;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div
        className={`mb-4 grid h-10 w-10 place-items-center rounded-lg ${accent ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
      >
        {icon}
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="mt-1 h-8 w-16" />
      ) : (
        <p className="font-display text-3xl font-extrabold">{value ?? "—"}</p>
      )}
      {hint && !loading && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
