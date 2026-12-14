import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Sparkles,
  Search,
  ArrowRightLeft,
  Coins,
  Star,
  Calendar,
  GraduationCap,
  BookOpen,
  Filter,
  BadgeCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { fetchMatchesForUser, MatchedUser } from "@/lib/matching";
import { RequestExchangeDialog } from "@/components/exchange/RequestExchangeDialog";

export const Route = createFileRoute("/_authenticated/matches")({
  head: () => ({
    meta: [
      { title: "Skill Matches | TRADEOFF" },
      { name: "description", content: "Discover reciprocal skill exchange partners." },
    ],
  }),
  component: MatchesPage,
});

function MatchesPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "reciprocal" | "credits">("all");
  const [sortBy, setSortBy] = useState<"match" | "rating">("match");

  const {
    data: matches = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["matches", user?.id],
    queryFn: () => (user ? fetchMatchesForUser(user.id) : []),
    enabled: !!user,
  });

  const filteredMatches = matches
    .filter((m) => {
      const matchesSearch =
        m.fullName.toLowerCase().includes(search.toLowerCase()) ||
        (m.headline && m.headline.toLowerCase().includes(search.toLowerCase())) ||
        m.theyCanTeachYou.some((s) => s.toLowerCase().includes(search.toLowerCase())) ||
        m.youCanTeachThem.some((s) => s.toLowerCase().includes(search.toLowerCase()));

      if (!matchesSearch) return false;
      if (filterType === "reciprocal") return m.isReciprocal;
      if (filterType === "credits") return !m.isReciprocal;
      return true;
    })
    .sort((a, b) =>
      sortBy === "rating" ? b.ratingAvg - a.ratingAvg : b.matchScore - a.matchScore,
    );

  const reciprocalCount = matches.filter((m) => m.isReciprocal).length;

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-soft text-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <h1 className="font-display text-3xl font-extrabold text-foreground">
              Matching Engine
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Rule-based reciprocal matching connects complementary teachers and learners with zero
            waste.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/profile">Update My Skills</Link>
        </Button>
      </div>

      {/* Search & Tabs */}
      <div className="sticky top-16 z-20 flex flex-col gap-4 rounded-xl border border-border/70 bg-background/90 p-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by skill name or partner name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          Sort by
          <select
            aria-label="Sort matches"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "match" | "rating")}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="match">Best match</option>
            <option value="rating">Rating</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={filterType === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("all")}
          >
            All Matches ({matches.length})
          </Button>
          <Button
            variant={filterType === "reciprocal" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("reciprocal")}
            className="gap-1.5"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Reciprocal ({reciprocalCount})
          </Button>
          <Button
            variant={filterType === "credits" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterType("credits")}
            className="gap-1.5"
          >
            <Coins className="h-3.5 w-3.5" />
            Credit Opportunities
          </Button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-60" />
                </div>
              </div>
              <Skeleton className="mt-6 h-20 w-full rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredMatches.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-sm">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary-soft text-primary">
            <Filter className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-bold">No matches found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adding more skills to your profile (both Teach & Learn) to unlock more reciprocal
            partners.
          </p>
          <Button className="mt-4" asChild>
            <Link to="/profile">Add Skills to Profile</Link>
          </Button>
        </div>
      )}

      {/* Matches Grid */}
      {!isLoading && filteredMatches.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredMatches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      )}
    </main>
  );
}

function MatchCard({ match }: { match: MatchedUser }) {
  const initials = match.fullName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition hover:border-primary/40 hover:shadow-md">
      {/* Top Banner Tag */}
      <div className="mb-4 flex items-center justify-between">
        {match.isReciprocal ? (
          <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1 px-2.5 py-0.5 text-xs font-semibold">
            <ArrowRightLeft className="h-3 w-3" /> Direct Reciprocal Match
          </Badge>
        ) : (
          <Badge variant="secondary" className="gap-1 text-xs">
            <Coins className="h-3 w-3 text-primary" /> Credit Exchange
          </Badge>
        )}
        <span className="font-display text-sm font-extrabold text-primary">
          {match.matchScore}% Match
        </span>
      </div>

      {/* User Info */}
      <div className="flex items-start gap-4">
        <Avatar className="h-14 w-14 border border-border">
          {match.avatarUrl ? <AvatarImage src={match.avatarUrl} alt={match.fullName} /> : null}
          <AvatarFallback className="bg-secondary text-base font-bold text-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="truncate text-lg font-bold text-foreground">{match.fullName}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {match.headline || "TRADEOFF Member"}
          </p>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Star className="h-3.5 w-3.5 fill-sky-300 text-sky-300" />
              {match.ratingAvg.toFixed(1)} ({match.ratingCount})
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
              <Calendar className="h-3.5 w-3.5" />
              {match.availability}
            </span>
          </div>
        </div>
      </div>

      {/* Skills Matrix */}
      <div className="my-5 grid grid-cols-2 gap-3 rounded-xl bg-secondary/50 p-3.5 text-xs">
        <div>
          <span className="flex items-center gap-1 font-semibold text-primary">
            <GraduationCap className="h-3.5 w-3.5" /> Can Teach You:
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {match.theyCanTeachYou.length > 0 ? (
              match.theyCanTeachYou.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-medium text-primary"
                >
                  {s}
                  {match.verifiedSkills.includes(s) && (
                    <BadgeCheck
                      className="h-3.5 w-3.5 text-emerald-600"
                      aria-label="Verified teaching skill"
                    />
                  )}
                </span>
              ))
            ) : (
              <span className="text-muted-foreground italic">None listed</span>
            )}
          </div>
        </div>

        <div>
          <span className="flex items-center gap-1 font-semibold text-foreground">
            <BookOpen className="h-3.5 w-3.5" /> Wants to Learn:
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {match.youCanTeachThem.length > 0 ? (
              match.youCanTeachThem.map((s) => (
                <span
                  key={s}
                  className="rounded bg-card px-2 py-0.5 font-medium border border-border"
                >
                  {s}
                </span>
              ))
            ) : (
              <span className="text-muted-foreground italic">None listed</span>
            )}
          </div>
        </div>
      </div>

      {/* Explanation Box */}
      <div className="rounded-xl border border-dashed border-border bg-card p-3 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">Why you matched:</p>
        <p className="mt-0.5">{match.explanation}</p>
      </div>

      {/* Actions */}
      <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-border">
        <RequestExchangeDialog match={match} />
      </div>
    </div>
  );
}
