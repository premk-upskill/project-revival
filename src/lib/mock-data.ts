import type { Profile } from "@/lib/auth";
import type { MasterSkill, UserSkill } from "@/lib/skills";
import type { ExchangeRequest } from "@/lib/exchanges";
import type { CreditTransaction } from "@/lib/wallet";
import type { NotificationItem } from "@/lib/notifications";
import { generateUUID } from "@/lib/utils";

export const DEMO_ID = "demo-learner";
export const TEACHER_ID = "demo-teacher";
const KEY = "tradeoff-demo-data-v1";
const ACTIVE_KEY = "tradeoff-active-persona";
export type PersonaId = typeof DEMO_ID | typeof TEACHER_ID;
export type DemoState = {
  profile: Profile;
  userSkills: UserSkill[];
  requests: ExchangeRequest[];
  transactions: CreditTransaction[];
  notifications: NotificationItem[];
};
type PersistedDemo = {
  profiles: Record<PersonaId, Profile>;
  skills: Record<PersonaId, UserSkill[]>;
  requests: ExchangeRequest[];
  transactions: CreditTransaction[];
  notifications: NotificationItem[];
};

export const masterSkills: MasterSkill[] = (
  [
    ["skill-react", "React", "Web Development"],
    ["skill-typescript", "TypeScript", "Web Development"],
    ["skill-design", "Graphic Design", "Design"],
    ["skill-figma", "Figma", "Design"],
    ["skill-spanish", "Spanish", "Languages"],
    ["skill-photography", "Photography", "Creative"],
  ] as [string, string, string][]
).map(([id, name, category]) => ({ id, name, category, description: null }));

function cleanState(): PersistedDemo {
  const now = new Date().toISOString();
  const profile = (
    id: PersonaId,
    full_name: string,
    email: string,
    headline: string,
    credits: number,
    rating_avg: number,
    rating_count: number,
  ) =>
    ({
      id,
      full_name,
      email,
      headline,
      bio: "",
      avatar_url: null,
      to_credits: credits,
      rating_avg,
      rating_count,
      availability: id === DEMO_ID ? "Flexible" : "Weekends",
      created_at: now,
      updated_at: now,
    }) as Profile;
  const alex = profile(
    DEMO_ID,
    "Alex Morgan",
    "alex@demo.tradeoff",
    "Frontend learner & design enthusiast",
    5,
    5,
    2,
  );
  const jamie = profile(
    TEACHER_ID,
    "Jamie Chen",
    "jamie@demo.tradeoff",
    "Full-stack developer",
    8,
    4.9,
    18,
  );
  const skill = (
    id: string,
    user_id: PersonaId,
    skill_id: string,
    type: UserSkill["type"],
    proficiency: UserSkill["proficiency"],
  ): UserSkill => ({
    id,
    user_id,
    skill_id,
    type,
    proficiency,
    description: null,
    verification_status:
      user_id === TEACHER_ID && skill_id === "skill-react" && type === "teach"
        ? "verified"
        : "unverified",
    ai_feedback: null,
    ai_score: null,
    skills: masterSkills.find((s) => s.id === skill_id)!,
  });
  const request = (
    id: string,
    status: ExchangeRequest["status"],
    created_at: string,
  ): ExchangeRequest => ({
    id,
    requester_id: DEMO_ID,
    provider_id: TEACHER_ID,
    skill_id: "skill-react",
    offered_skill_id: null,
    exchange_type: "credit",
    message: "I'd love a one-hour React session.",
    proposed_at: null,
    duration_minutes: 60,
    status,
    created_at,
    skill: { name: "React" },
    offered_skill: null,
    requester: { full_name: "Alex Morgan", avatar_url: null },
    provider: { full_name: "Jamie Chen", avatar_url: null },
  });
  return {
    profiles: { [DEMO_ID]: alex, [TEACHER_ID]: jamie },
    skills: {
      [DEMO_ID]: [
        skill("ds1", DEMO_ID, "skill-design", "teach", "advanced"),
        skill("ds2", DEMO_ID, "skill-react", "learn", "beginner"),
      ],
      [TEACHER_ID]: [
        skill("js1", TEACHER_ID, "skill-react", "teach", "advanced"),
        skill("js2", TEACHER_ID, "skill-typescript", "teach", "intermediate"),
        skill("js3", TEACHER_ID, "skill-spanish", "learn", "beginner"),
      ],
    },
    requests: [
      request("sample-pending", "pending", now),
      request("sample-accepted", "accepted", new Date(Date.now() - 3600000).toISOString()),
    ],
    transactions: [
      {
        id: "welcome-alex",
        user_id: DEMO_ID,
        amount: 5,
        transaction_type: "welcome_bonus",
        reference_id: null,
        description: "Welcome to TRADEOFF",
        created_at: now,
      },
      {
        id: "welcome-jamie",
        user_id: TEACHER_ID,
        amount: 8,
        transaction_type: "welcome_bonus",
        reference_id: null,
        description: "Welcome to TRADEOFF",
        created_at: now,
      },
    ],
    notifications: [],
  };
}
function load(): PersistedDemo {
  const initial = cleanState();
  if (typeof localStorage === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const data = JSON.parse(raw) as PersistedDemo;
    return {
      ...initial,
      ...data,
      profiles: { ...initial.profiles, ...data.profiles },
      skills: { ...initial.skills, ...data.skills },
      notifications: data.notifications ?? [],
    };
  } catch {
    return initial;
  }
}
export function activeDemoPersona(): PersonaId {
  return typeof localStorage !== "undefined" && localStorage.getItem(ACTIVE_KEY) === TEACHER_ID
    ? TEACHER_ID
    : DEMO_ID;
}
export function readDemo(): DemoState {
  const data = load();
  const id = activeDemoPersona();
  return {
    profile: data.profiles[id],
    userSkills: data.skills[id],
    requests: data.requests,
    transactions: data.transactions,
    notifications: data.notifications,
  };
}
export function writeDemo(state: DemoState) {
  const data = load();
  const id = activeDemoPersona();
  data.profiles[id] = state.profile;
  data.skills[id] = state.userSkills;
  data.requests = state.requests;
  data.transactions = state.transactions;
  data.notifications = state.notifications ?? [];
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("tradeoff-demo-change"));
}
export function switchDemoPersona(personaId: PersonaId) {
  localStorage.setItem(ACTIVE_KEY, personaId);
  window.dispatchEvent(new Event("tradeoff-demo-change"));
}
export function resetDemo() {
  localStorage.removeItem(KEY);
  localStorage.setItem(ACTIVE_KEY, DEMO_ID);
  window.dispatchEvent(new Event("tradeoff-demo-change"));
}
export function completeDemoExchange(requestId: string, rating: number, comment: string) {
  const data = load();
  const request = data.requests.find((r) => r.id === requestId);
  if (!request || request.status !== "accepted")
    throw new Error("Only accepted sessions can be completed");
  request.status = "completed";
  if (request.exchange_type === "credit") {
    const from = data.profiles[request.requester_id as PersonaId];
    const to = data.profiles[request.provider_id as PersonaId];
    if (!from || !to || from.to_credits < 1) throw new Error("Not enough TO Credits");
    from.to_credits -= 1;
    to.to_credits += 1;
    const now = new Date().toISOString();
    data.transactions.unshift(
      {
        id: generateUUID(),
        user_id: from.id,
        amount: -1,
        transaction_type: "session_spent",
        reference_id: request.id,
        description: `Session: ${request.skill?.name}`,
        created_at: now,
      },
      {
        id: generateUUID(),
        user_id: to.id,
        amount: 1,
        transaction_type: "session_earned",
        reference_id: request.id,
        description: `Taught ${request.skill?.name}`,
        created_at: now,
      },
    );
  }
  const reviewerId = activeDemoPersona();
  const revieweeId = (
    reviewerId === request.requester_id ? request.provider_id : request.requester_id
  ) as PersonaId;
  const reviewee = data.profiles[revieweeId];
  if (reviewee) {
    reviewee.rating_avg = Number(
      (
        (reviewee.rating_avg * reviewee.rating_count + rating) /
        (reviewee.rating_count + 1)
      ).toFixed(2),
    );
    reviewee.rating_count += 1;
  }
  data.notifications.unshift({
    id: generateUUID(),
    user_id: revieweeId,
    title: "Session completed",
    message: `${data.profiles[reviewerId]?.full_name ?? "Your partner"} left a ${rating}-star review${comment ? `: ${comment}` : "."}`,
    link: "/requests",
    read: false,
    created_at: new Date().toISOString(),
  });
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("tradeoff-demo-change"));
}
export function markDemoNotificationRead(id: string) {
  const data = load();
  data.notifications = data.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("tradeoff-demo-change"));
}
export const isDemoMode = () =>
  typeof localStorage !== "undefined" && localStorage.getItem("tradeoff-demo-mode") === "on";
export function demoProfiles() {
  const d = load();
  return [d.profiles[TEACHER_ID], d.profiles[DEMO_ID]].map((p) => ({ ...p }));
}
export function saveDemoProfile(
  patch: Partial<Pick<Profile, "full_name" | "headline" | "bio" | "avatar_url">>,
) {
  const state = readDemo();
  state.profile = { ...state.profile, ...patch };
  writeDemo(state);
}
export function saveDemoSkillVerification(
  skillId: string,
  patch: Pick<UserSkill, "verification_status" | "ai_feedback" | "ai_score">,
) {
  const state = readDemo();
  state.userSkills = state.userSkills.map((skill) =>
    skill.id === skillId ? { ...skill, ...patch } : skill,
  );
  writeDemo(state);
}
