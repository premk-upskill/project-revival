import type { Profile } from "@/lib/auth";
import type { MasterSkill, UserSkill } from "@/lib/skills";
import type { ExchangeRequest } from "@/lib/exchanges";
import type { CreditTransaction } from "@/lib/wallet";

export const DEMO_ID = "demo-learner";
const KEY = "tradeoff-demo-data-v1";
export type DemoState = { profile: Profile; userSkills: UserSkill[]; requests: ExchangeRequest[]; transactions: CreditTransaction[] };

export const masterSkills: MasterSkill[] = ([
  ["skill-react", "React", "Web Development"], ["skill-typescript", "TypeScript", "Web Development"],
  ["skill-design", "Graphic Design", "Design"], ["skill-figma", "Figma", "Design"],
  ["skill-spanish", "Spanish", "Languages"], ["skill-photography", "Photography", "Creative"],
] as [string, string, string][]).map(([id, name, category]) => ({ id, name, category, description: null }));

function initial(): DemoState {
  const now = new Date().toISOString();
  return {
    profile: { id: DEMO_ID, full_name: "Alex Morgan", email: "alex@demo.tradeoff", headline: "Frontend learner & design enthusiast", bio: "Exploring great interfaces and practical web development.", avatar_url: null, to_credits: 5, rating_avg: 5, rating_count: 2, availability: "Flexible", created_at: now, updated_at: now } as Profile,
    userSkills: [
      { id: "ds1", user_id: DEMO_ID, skill_id: "skill-design", type: "teach", proficiency: "advanced", description: null, skills: masterSkills[2] },
      { id: "ds2", user_id: DEMO_ID, skill_id: "skill-react", type: "learn", proficiency: "beginner", description: null, skills: masterSkills[0] },
    ] as UserSkill[],
    requests: [],
    transactions: [{ id: "welcome", user_id: DEMO_ID, amount: 5, transaction_type: "welcome_bonus", reference_id: null, description: "Welcome to TRADEOFF", created_at: now }],
  };
}
export function readDemo(): DemoState { if (typeof localStorage === "undefined") return initial(); try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) as DemoState : initial(); } catch { return initial(); } }
export function writeDemo(data: DemoState) { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event("tradeoff-demo-change")); }
export function resetDemo() { localStorage.removeItem(KEY); }
export const isDemoMode = () => typeof localStorage !== "undefined" && localStorage.getItem("tradeoff-demo-mode") === "on";
export function demoProfiles() { return [
  { id: "demo-teacher", full_name: "Jamie Chen", headline: "Full-stack developer", avatar_url: null, rating_avg: 4.9, rating_count: 18, to_credits: 8, availability: "Weekends" },
  { id: "demo-peer", full_name: "Sam Rivera", headline: "Product designer", avatar_url: null, rating_avg: 4.8, rating_count: 12, to_credits: 4, availability: "Evenings" },
]; }
export function saveDemoProfile(patch: Partial<Pick<Profile, "full_name" | "headline" | "bio">>) { const state = readDemo(); state.profile = { ...state.profile, ...patch }; writeDemo(state); }
