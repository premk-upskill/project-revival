import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  Coins,
  GraduationCap,
  MoveUpRight,
  ShieldCheck,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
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

const skillGroups = [
  { label: "Design", skills: ["UI / UX", "Motion", "Illustration", "Photography"] },
  { label: "Technology", skills: ["React", "Python", "Data analysis", "No-code"] },
  { label: "Life & craft", skills: ["Spanish", "Guitar", "Cooking", "Public speaking"] },
];

function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <SiteNav />
      <main>
        <section className="relative isolate border-b border-border/70">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-40 -top-44 h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,oklch(0.55_0.17_250_/_18%),transparent_68%)] blur-3xl motion-safe:animate-[ambient-drift_22s_ease-in-out_infinite] motion-reduce:animate-none" />
            <div className="absolute left-[34%] top-28 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,oklch(0.68_0.2_255_/_12%),transparent_68%)] blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(1_0_0_/_2%)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0_/_2%)_1px,transparent_1px)] bg-[size:5rem_5rem] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-24 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 lg:px-12 lg:pb-28 lg:pt-24">
            <div className="relative z-10 max-w-3xl">
              <p className="inline-flex items-center gap-2 border-l border-primary pl-3 font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground sm:text-xs">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50 motion-reduce:animate-none" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
                TRADEOFF PROTOCOL <span className="text-primary">/</span> PEER VALUE NETWORK
              </p>
              <h1 className="mt-7 max-w-3xl font-display text-[clamp(3.4rem,9vw,7.6rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.065em] text-foreground">
                Skill has
                <br />
                <span className="text-foreground">real value.</span>
                <br />
                <span className="relative inline-block bg-gradient-to-r from-primary via-sky-200 to-white bg-clip-text pb-2 text-transparent">
                  Zero cash
                  <br />
                  required.
                  <span aria-hidden="true" className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-primary via-sky-200/80 to-transparent shadow-[0_0_12px_oklch(0.68_0.2_255_/_55%)]" />
                </span>
              </h1>
              <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Trade what you know for what you want to learn. When skills don’t line up, teach a session and earn credits instead.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-12 rounded-md px-6 font-semibold shadow-[0_0_30px_oklch(0.68_0.2_255_/_15%)] transition-shadow hover:shadow-[0_0_34px_oklch(0.68_0.2_255_/_35%)]">
                  <Link to="/register">Start exchanging <ArrowRight className="ml-1 h-4 w-4" /></Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 rounded-md border-white/10 bg-white/[0.035] px-6 font-mono text-xs tracking-wide text-foreground backdrop-blur-md hover:bg-white/[0.08] hover:text-foreground">
                  <Link to="/login">Sign in</Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-2"><Coins className="h-3.5 w-3.5 text-primary" />5 welcome credits</span>
                <span className="hidden h-3 w-px bg-border sm:block" />
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />Credits settle after the session</span>
              </div>
            </div>

            <ExchangePreview />
          </div>

          <div className="border-t border-border/60 bg-black/20">
            <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-hidden px-5 py-4 sm:px-8 lg:px-12">
              <span className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-muted-foreground">SKILLS IN MOTION</span>
              <div className="h-4 w-px shrink-0 bg-border" />
              <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
                <div className="flex w-max items-center gap-2.5 motion-safe:animate-[ticker-scroll_38s_linear_infinite] motion-reduce:animate-none">
                  {[...skillGroups.flatMap((group) => group.skills), ...skillGroups.flatMap((group) => group.skills)].map((skill, index) => (
                    <span key={`${skill}-${index}`} className="inline-flex items-center gap-2 rounded-sm border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-xs text-muted-foreground">
                    <span className={`h-1.5 w-1.5 rounded-full ${index % 3 === 0 ? "bg-primary" : index % 3 === 1 ? "bg-sky-300" : "bg-violet-300"}`} />{skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-primary">A BETTER KIND OF CURRENCY</p>
              <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">A network that moves knowledge.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">Start with a skill you have. Find a person who needs it, and learn something valuable in return.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <article id="modes" className="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-card/70 p-6 backdrop-blur-sm transition-colors hover:border-primary/30 sm:p-8 lg:col-span-7">
              <div aria-hidden="true" className="pointer-events-none absolute -right-10 top-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,oklch(0.55_0.19_250_/_15%),transparent_70%)] blur-2xl" />
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div><p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground">01 / DIRECT BARTER</p><h3 className="mt-3 font-display text-2xl font-semibold">A skill for a skill.</h3></div>
                  <span className="grid h-10 w-10 place-items-center rounded-md border border-white/10 bg-white/[0.03] text-primary"><ArrowLeftRight className="h-5 w-5" /></span>
                </div>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">When your goals align, both people learn. No credits needed.</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <SkillExchangePerson initial="A" name="Aisha" offer="React foundations" need="Motion design" tint="blue" />
                  <div className="mx-auto grid h-9 w-9 place-items-center rounded-full border border-sky-400/20 bg-sky-400/10 text-sky-300"><ArrowLeftRight className="h-4 w-4" /></div>
                  <SkillExchangePerson initial="R" name="Rohan" offer="Motion design" need="React foundations" tint="cyan" />
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs">
                  <span className="inline-flex items-center gap-2 text-emerald-300"><Check className="h-3.5 w-3.5" />Reciprocal match</span>
                  <span className="font-mono text-muted-foreground">0 credits exchanged</span>
                </div>
              </div>
            </article>

            <article className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-card/70 p-6 backdrop-blur-sm sm:p-8 lg:col-span-5">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,oklch(0.68_0.2_255_/_15%),transparent_70%)] blur-2xl" />
              <div className="relative">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground">02 / TO CREDIT WALLET</p><h3 className="mt-3 font-display text-2xl font-semibold">Value carries forward.</h3></div>
                  <Coins className="mt-1 h-5 w-5 text-primary" />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Teach one session. Use that credit to learn from anyone.</p>
                <div className="mt-7 rounded-lg border border-white/[0.08] bg-black/35 p-4">
                  <div className="flex items-center justify-between"><span className="font-mono text-[10px] tracking-wider text-muted-foreground">SAMPLE WALLET</span><span className="rounded-sm border border-emerald-400/15 bg-emerald-400/[0.06] px-2 py-1 font-mono text-[9px] text-emerald-300">SETTLED</span></div>
                  <div className="mt-3 flex items-end justify-between"><p className="font-display text-4xl font-semibold tracking-tight">05 <span className="text-sm font-medium text-muted-foreground">TO</span></p><span className="font-mono text-[10px] text-muted-foreground">welcome balance</span></div>
                  <div className="my-4 h-px bg-white/[0.07]" />
                  <div className="flex items-center justify-between gap-3 text-xs"><span className="inline-flex items-center gap-2 text-muted-foreground"><GraduationCap className="h-4 w-4 text-primary" />Teach a session</span><span className="font-mono text-emerald-300">+1 TO</span></div>
                </div>
                <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />Credits move only when the learner confirms the session.</div>
              </div>
            </article>

            <article id="skills" className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-card/45 p-6 backdrop-blur-sm sm:p-8 lg:col-span-12">
              <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-center">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground">03 / THE SKILL NETWORK</p>
                  <h3 className="mt-3 max-w-md font-display text-2xl font-semibold">Your next teacher is already out there.</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">A growing peer network connects practical skills, creative craft, and the people ready to share them.</p>
                  <Link to="/register" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-sky-200">Bring your skills <MoveUpRight className="h-4 w-4" /></Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {skillGroups.map((group) => (
                    <div key={group.label} className="rounded-lg border border-white/[0.07] bg-black/25 p-4">
                      <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{group.label}</p>
                      <div className="flex flex-wrap gap-1.5">{group.skills.map((skill) => <span key={skill} className="rounded-sm bg-white/[0.045] px-2 py-1 text-[11px] text-muted-foreground">{skill}</span>)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="border-y border-white/[0.06] bg-black/20">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 md:grid-cols-[0.7fr_1.3fr] md:items-center lg:px-12">
            <div><p className="font-mono text-[10px] tracking-[0.16em] text-primary">SIMPLE BY DESIGN</p><h2 className="mt-3 font-display text-3xl font-semibold">Make the first exchange.</h2></div>
            <div className="grid gap-5 sm:grid-cols-3">
              {[
                { icon: UserPlus, title: "Add your skills", text: "Choose what you can teach and want to learn." },
                { icon: Users, title: "Find your match", text: "Meet people with complementary goals." },
                { icon: Zap, title: "Trade or earn", text: "Swap directly or earn credits by teaching." },
              ].map((item) => <div key={item.title} className="border-l border-white/10 pl-4"><item.icon className="h-4 w-4 text-primary" /><h3 className="mt-3 text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.text}</p></div>)}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function ExchangePreview() {
  return (
    <div className="relative mx-auto w-full max-w-[33rem] lg:ml-auto">
      <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-[radial-gradient(ellipse,oklch(0.53_0.19_250_/_13%),transparent_67%)] blur-2xl" />
      <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#07080c]/90 shadow-[0_25px_100px_-45px_rgba(35,93,255,0.45)] backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-muted-foreground"><Activity className="h-3.5 w-3.5 text-emerald-400" />NETWORK PREVIEW</div>
          <span className="font-mono text-[9px] text-white/35">EXAMPLE EXCHANGE / 001</span>
        </div>
        <div className="relative px-4 py-5 sm:px-6 sm:py-6">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-80" viewBox="0 0 540 360" fill="none" preserveAspectRatio="none">
            <defs><linearGradient id="flow" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#4087ff" stopOpacity="0"/><stop offset=".5" stopColor="#62b8ff"/><stop offset="1" stopColor="#d6dfff" stopOpacity="0"/></linearGradient></defs>
            <path d="M32 102C140 102 135 238 270 238S398 104 508 104" stroke="url(#flow)" strokeWidth="1" strokeDasharray="3 7" />
            <circle cx="270" cy="238" r="3" fill="#6bbaff" />
            <circle cx="270" cy="238" r="14" stroke="#6bbaff" strokeOpacity=".2" />
          </svg>
          <div className="relative grid gap-3 sm:grid-cols-2">
            <LedgerPerson label="TEACHES" name="Aisha K." skill="React foundations" avatar="A" />
            <LedgerPerson label="WANTS TO LEARN" name="Rohan M." skill="Motion design" avatar="R" />
          </div>
          <div className="relative mx-auto my-4 flex w-fit items-center gap-2 rounded-full border border-sky-300/20 bg-sky-300/[0.06] px-3 py-1.5 font-mono text-[10px] text-sky-200 shadow-[0_0_24px_-10px_rgba(71,155,255,0.6)]">
            <ArrowLeftRight className="h-3.5 w-3.5" />RECIPROCAL MATCH <span className="text-white/35">/</span> NO CREDITS
          </div>
          <div className="relative rounded-md border border-white/[0.07] bg-black/45 px-3.5 py-3 sm:px-4">
            <div className="flex items-center justify-between gap-3"><span className="font-mono text-[9px] tracking-[0.13em] text-muted-foreground">EXCHANGE LEDGER <span className="text-white/30">· SAMPLE</span></span><span className="font-mono text-[9px] text-emerald-300">READY TO CONNECT</span></div>
            <div className="mt-2.5 flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-xs"><span className="grid h-5 w-5 place-items-center rounded-sm bg-primary/15 text-primary"><Check className="h-3 w-3" /></span>Two skills. Shared value.</span><span className="font-mono text-[9px] text-muted-foreground">1:1 BARTER</span></div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.08] bg-white/[0.018] px-4 py-3 font-mono text-[9px] tracking-[0.08em] text-white/40 sm:px-5"><span>PEER-TO-PEER EXCHANGE</span><span>FAIR VALUE / NO CASH</span></div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-md border border-white/10 bg-[#0b0d12]/90 px-3 py-2 text-[10px] shadow-xl sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Your skills hold value</div>
    </div>
  );
}

function LedgerPerson({ label, name, skill, avatar }: { label: string; name: string; skill: string; avatar: string }) {
  return (
    <div className="rounded-md border border-white/[0.08] bg-[#0a0b10]/90 p-3.5 sm:p-4">
      <p className="font-mono text-[9px] tracking-[0.13em] text-muted-foreground">{label}</p>
      <div className="mt-3 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.045] font-display text-sm font-semibold text-foreground">{avatar}</span>
        <div className="min-w-0"><p className="text-xs font-semibold text-foreground">{name}</p><p className="mt-0.5 truncate text-[11px] text-muted-foreground">{skill}</p></div>
      </div>
    </div>
  );
}

function SkillExchangePerson({ initial, name, offer, need, tint }: { initial: string; name: string; offer: string; need: string; tint: "blue" | "cyan" }) {
  const avatarStyle = tint === "blue" ? "border-sky-400/20 bg-sky-400/10 text-sky-200" : "border-violet-300/20 bg-violet-300/10 text-violet-200";
  return (
    <div className="rounded-lg border border-white/[0.07] bg-black/25 p-3.5">
      <div className="flex items-center gap-2.5"><span className={`grid h-8 w-8 place-items-center rounded-full border text-xs font-semibold ${avatarStyle}`}>{initial}</span><span className="text-xs font-semibold">{name}</span></div>
      <div className="mt-3 space-y-2"><p className="flex items-start gap-2 text-[11px] leading-4 text-muted-foreground"><GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span>Can teach <b className="font-medium text-foreground">{offer}</b></span></p><p className="flex items-start gap-2 text-[11px] leading-4 text-muted-foreground"><BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" /><span>Wants to learn <b className="font-medium text-foreground">{need}</b></span></p></div>
    </div>
  );
}
