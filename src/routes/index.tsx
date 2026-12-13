import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftRight, ArrowRight, Coins, ShieldCheck, Sparkles, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteNav } from "@/components/layout/SiteNav";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TRADEOFF — Exchange what you know. Learn what you need." },
      { name: "description", content: "TRADEOFF is a peer-to-peer skill exchange: trade skills directly or earn TO Credits by teaching." },
      { property: "og:title", content: "TRADEOFF — Exchange what you know. Learn what you need." },
      { property: "og:description", content: "Trade skills directly or earn TO Credits by teaching others." },
    ],
  }),
  component: Landing,
});

const skills = ["Python", "UI/UX Design", "Guitar", "Spanish", "Public Speaking", "Data Analysis", "Photography", "React", "Excel", "Video Editing"];

function Landing() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Sparkles className="h-3.5 w-3.5" /> 5 free TO Credits when you join
          </span>
          <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] text-foreground md:text-6xl">
            Exchange what you know.<br /><span className="text-primary">Learn what you need.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Everyone is both a teacher and a learner. Swap skills one-to-one, or teach anyone and spend the credits you earn.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6 shadow-[var(--shadow-glow)]">
              <Link to="/register">Get started <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 bg-card px-6">
              <Link to="/login">Log in</Link>
            </Button>
          </div>
        </div>
        <TradeCard />
      </section>

      <section id="how" className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-extrabold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: UserPlus, t: "List your skills", d: "Add what you can teach and what you want to learn." },
              { icon: Users, t: "Get matched", d: "We surface people whose goals complement yours." },
              { icon: ArrowLeftRight, t: "Swap or spend", d: "Trade directly, or use TO Credits when there's no direct match." },
            ].map((s, i) => (
              <div key={s.t} className="rounded-2xl border border-border bg-background p-6">
                <div className="flex items-center justify-between">
                  <s.icon className="h-6 w-6 text-primary" />
                  <span className="font-display text-sm font-bold text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-bold">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="modes" className="mx-auto grid max-w-6xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div className="rounded-3xl bg-foreground p-8 text-background">
          <ArrowLeftRight className="h-7 w-7 text-primary" />
          <h3 className="mt-6 text-2xl font-extrabold">Direct Trade</h3>
          <p className="mt-2 text-background/70">You teach Python, they teach UI/UX. A reciprocal match — no credits needed.</p>
        </div>
        <div className="rounded-3xl bg-primary p-8 text-primary-foreground">
          <Coins className="h-7 w-7" />
          <h3 className="mt-6 text-2xl font-extrabold">Credit-Based Learning</h3>
          <p className="mt-2 text-primary-foreground/85">Teach a session, earn TO Credits once the learner confirms, then spend them to learn anything.</p>
        </div>
      </section>

      <section id="skills" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 className="text-3xl font-extrabold">Popular skills</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {skills.map((s) => (
            <span key={s} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium">{s}</span>
          ))}
        </div>
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {[
            { t: "Free to start", d: "5 welcome credits for every new member." },
            { t: "Fair by design", d: "Credits move only after the learner validates the session." },
            { t: "Trusted community", d: "Ratings and reviews after every exchange." },
          ].map((w) => (
            <div key={w.t} className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div><p className="font-semibold">{w.t}</p><p className="text-sm text-muted-foreground">{w.d}</p></div>
            </div>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}

function TradeCard() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2rem] bg-primary/10 blur-2xl" />
      <div className="relative space-y-3 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Match found</p>
        {[
          { n: "Aisha", teach: "Python", learn: "UI/UX" },
          { n: "Rohan", teach: "UI/UX", learn: "Python" },
        ].map((p) => (
          <div key={p.n} className="flex items-center gap-3 rounded-2xl bg-background p-4">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary font-bold">{p.n[0]}</span>
            <div className="flex-1">
              <p className="font-semibold">{p.n}</p>
              <p className="text-xs text-muted-foreground">Teaches <b className="text-foreground">{p.teach}</b> · wants {p.learn}</p>
            </div>
          </div>
        ))}
        <div className="flex items-center justify-between rounded-2xl bg-primary-soft p-4 text-sm font-semibold text-accent-foreground">
          <span className="flex items-center gap-2"><ArrowLeftRight className="h-4 w-4" /> Direct trade</span>
          <span>0 credits</span>
        </div>
      </div>
    </div>
  );
}
