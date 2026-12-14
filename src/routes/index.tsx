import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Coins,
  GraduationCap,
  MoveUpRight,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteNav } from "@/components/layout/SiteNav";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TRADEOFF — Exchange what you know. Learn what you need." },
      {
        name: "description",
        content:
          "TRADEOFF is a peer-to-peer skill exchange: trade skills directly or earn TO Credits by teaching.",
      },
      { property: "og:title", content: "TRADEOFF — Exchange what you know. Learn what you need." },
      {
        property: "og:description",
        content: "Trade skills directly or earn TO Credits by teaching others.",
      },
    ],
  }),
  component: Landing,
});

const skills = [
  "Product design",
  "Languages",
  "Photography",
  "React",
  "Public speaking",
  "Music",
  "Data analysis",
  "Cooking",
  "Motion design",
  "Writing",
];

function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <SiteNav />
      <main>
        <section
          className="hero-film relative isolate flex min-h-[700px] items-center overflow-hidden bg-[#071725] text-white sm:min-h-[760px]"
          onPointerMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width - 0.5;
            const y = (event.clientY - bounds.top) / bounds.height - 0.5;
            event.currentTarget.style.setProperty("--pointer-x", `${x * 24}px`);
            event.currentTarget.style.setProperty("--pointer-y", `${y * 24}px`);
          }}
          onPointerLeave={(event) => {
            event.currentTarget.style.setProperty("--pointer-x", "0px");
            event.currentTarget.style.setProperty("--pointer-y", "0px");
          }}
        >
          <video
            className="hero-film__video absolute inset-0 -z-20 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="https://images.pexels.com/videos/4508059/pexels-photo-4508059.jpeg?auto=compress&dpr=1&h=750&w=1260"
            aria-hidden="true"
          >
            <source
              src="https://videos.pexels.com/video-files/4508059/4508059-uhd_3840_1500_25fps.mp4"
              type="video/mp4"
            />
          </video>
          <div className="hero-film__wash absolute inset-0 -z-10" aria-hidden="true" />
          <div
            className="hero-film__grid pointer-events-none absolute inset-0 -z-10"
            aria-hidden="true"
          />
          <div
            className="hero-orbit hero-orbit--one pointer-events-none absolute -right-20 top-16 -z-10 h-[34rem] w-[34rem] rounded-full border border-white/15"
            aria-hidden="true"
          />
          <div
            className="hero-orbit hero-orbit--two pointer-events-none absolute right-4 top-36 -z-10 h-[24rem] w-[24rem] rounded-full border border-white/10"
            aria-hidden="true"
          />

          <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 pb-24 pt-24 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:py-32">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.08] px-3.5 py-2 text-xs text-white/85 backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-cyan-200 opacity-60 motion-reduce:animate-none" />
                  <span className="relative h-2 w-2 rounded-full bg-cyan-200" />
                </span>
                A more human way to learn
              </div>
              <h1 className="max-w-[13ch] font-display text-[clamp(3.7rem,7.5vw,7rem)] font-medium leading-[.93] tracking-[-.065em] text-white">
                Your skills are worth <span className="text-cyan-100">sharing.</span>
              </h1>
              <p className="mt-7 max-w-lg text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
                Trade what you know for what you want to learn. If your skills don’t line up, teach
                a session and earn credits for your next one.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full bg-white px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-black/10 hover:bg-cyan-50"
                >
                  <Link to="/register">
                    Start exchanging <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-white/40 bg-white/[0.06] px-6 text-sm text-white backdrop-blur-md hover:bg-white/15 hover:text-white"
                >
                  <Link to="/login">Explore your account</Link>
                </Button>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/70">
                <span className="inline-flex items-center gap-2">
                  <Coins className="h-4 w-4 text-cyan-200" />5 welcome credits
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-cyan-200" />
                  Credits settle after the session
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[32rem] lg:ml-auto">
              <div className="absolute -inset-10 rounded-full bg-cyan-200/20 blur-[90px]" />
              <div className="exchange-glass relative rounded-[1.65rem] border border-white/30 p-5 shadow-[0_35px_100px_-38px_rgba(0,0,0,.8)] backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between border-b border-white/20 pb-4 text-xs text-white/75">
                  <span className="inline-flex items-center gap-2">
                    <Workflow className="h-4 w-4 text-cyan-100" />A good match, in motion
                  </span>
                  <span className="font-mono text-[10px] tracking-widest text-white/55">
                    EXCHANGE 001
                  </span>
                </div>
                <div className="relative grid gap-3 py-6 sm:grid-cols-2">
                  <MatchPerson
                    initial="A"
                    name="Aisha K."
                    label="CAN TEACH"
                    skill="React foundations"
                  />
                  <MatchPerson
                    initial="R"
                    name="Rohan M."
                    label="CAN TEACH"
                    skill="Motion design"
                  />
                  <div className="absolute left-1/2 top-1/2 z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/35 bg-[#14354a]/90 text-cyan-100 shadow-lg">
                    <Workflow className="h-4 w-4" />
                  </div>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/[0.09] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[.18em] text-white/55">
                        Shared value
                      </p>
                      <p className="mt-1.5 text-sm font-medium">React for motion design</p>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-cyan-100/15 text-cyan-100">
                      <Check className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="mt-5 h-px bg-white/15" />
                  <div className="mt-4 flex items-center justify-between text-xs text-white/65">
                    <span>Direct skill exchange</span>
                    <span className="text-cyan-100">No credits needed</span>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between text-[11px] text-white/55">
                  <span>Learn together, on your terms</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-200" />
                    Good fit
                  </span>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-5 hidden items-center gap-2.5 rounded-2xl border border-white/30 bg-[#102b3b]/85 px-4 py-3 text-xs text-white shadow-xl backdrop-blur-lg sm:flex">
                <Sparkles className="h-4 w-4 text-cyan-100" />
                Skills create value
              </div>
            </div>
          </div>
          <a
            href="#how"
            aria-label="Scroll to how it works"
            className="absolute bottom-7 left-1/2 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full border border-white/25 text-white/75 transition hover:-translate-y-1 hover:bg-white/10"
          >
            <ArrowDown className="h-4 w-4" />
          </a>
          <div
            className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-background to-transparent"
            aria-hidden="true"
          />
        </section>

        <section id="how" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
          <div className="grid gap-5 md:grid-cols-[1fr_.55fr] md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
                Knowledge moves both ways
              </p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl font-medium leading-tight tracking-[-.045em] sm:text-5xl">
                An exchange that works for you.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-muted-foreground">
              Some people trade skill for skill. Others teach, earn credits, and choose what they
              want to learn next.
            </p>
          </div>

          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            <FeatureCard
              number="01"
              icon={Users}
              title="Find your people"
              text="Connect with learners and teachers who share your interests and complement your skills."
            />
            <FeatureCard
              number="02"
              icon={GraduationCap}
              title="Share what you know"
              text="Set up a session that fits your schedule, and make your experience useful to someone else."
            />
            <FeatureCard
              number="03"
              icon={Coins}
              title="Keep value moving"
              text="Trade directly or earn TO Credits by teaching. Use your balance when you’re ready to learn."
            />
          </div>
        </section>

        <section
          id="modes"
          className="mx-4 overflow-hidden rounded-[2rem] bg-[#eaf1f4] sm:mx-6 lg:mx-10"
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 sm:px-10 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
                Simple by design
              </p>
              <h2 className="mt-4 font-display text-4xl font-medium leading-tight tracking-[-.045em] sm:text-5xl">
                Give a little. Gain a lot.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate-600">
                Build practical skills through real conversations and shared experience, one
                exchange at a time.
              </p>
              <Link
                to="/register"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                Make your first exchange <MoveUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                "Product design",
                "Languages",
                "Photography",
                "React",
                "Public speaking",
                "Music",
                "Data analysis",
                "Cooking",
              ].map((skill, i) => (
                <div
                  key={skill}
                  className={`flex items-center justify-between rounded-2xl border border-white/80 bg-white/75 px-4 py-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md ${i % 2 === 1 ? "sm:translate-y-5" : ""}`}
                >
                  <span className="text-sm font-medium text-slate-800">{skill}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="skills" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
                Every skill has a place
              </p>
              <h2 className="mt-4 font-display text-4xl font-medium tracking-[-.045em] sm:text-5xl">
                What would you like to learn?
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-muted-foreground">
              From practical know-how to creative pursuits, start with the curiosity you already
              have.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-2.5">
            {skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-border bg-card px-4 py-2.5 text-sm text-foreground shadow-sm transition hover:border-primary/40 hover:bg-primary/5"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-28 lg:px-12">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[2rem] bg-[#0d2638] px-7 py-10 text-white sm:px-12 sm:py-14 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-cyan-100/80">
                Start with what you know
              </p>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-medium tracking-[-.04em] sm:text-4xl">
                Your next great lesson starts with a conversation.
              </h2>
              <p className="mt-3 text-sm text-white/65">
                Join a community built around generosity, curiosity, and shared growth.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="h-12 shrink-0 rounded-full bg-white px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-50"
            >
              <Link to="/register">
                Create your account <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function MatchPerson({
  initial,
  name,
  label,
  skill,
}: {
  initial: string;
  name: string;
  label: string;
  skill: string;
}) {
  return (
    <div className="rounded-2xl border border-white/20 bg-[#0a2535]/55 p-4">
      <p className="text-[10px] uppercase tracking-[.16em] text-white/55">{label}</p>
      <div className="mt-4 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-gradient-to-br from-cyan-100/35 to-sky-100/5 text-sm font-semibold text-white">
          {initial}
        </span>
        <div>
          <p className="text-sm font-medium text-white">{name}</p>
          <p className="mt-0.5 text-xs text-white/60">{skill}</p>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  number,
  icon: Icon,
  title,
  text,
}: {
  number: string;
  icon: typeof Users;
  title: string;
  text: string;
}) {
  return (
    <article className="group rounded-3xl border border-border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-7">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-widest text-muted-foreground">{number}</span>
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/8 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <h3 className="mt-8 font-display text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}
