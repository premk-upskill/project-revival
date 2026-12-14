import { supabase } from "@/integrations/supabase/client";
import {
  activeDemoPersona,
  demoProfiles,
  isDemoMode,
  masterSkills,
  readDemo,
  writeDemo,
} from "@/lib/mock-data";
import { generateUUID } from "@/lib/utils";

export type ExchangeStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed";
export type ExchangeType = "reciprocal" | "credit";

export interface ExchangeRequest {
  id: string;
  requester_id: string;
  provider_id: string;
  skill_id: string;
  offered_skill_id: string | null;
  exchange_type: ExchangeType;
  message: string | null;
  proposed_at: string | null;
  duration_minutes: number;
  status: ExchangeStatus;
  created_at: string;
  skill: { name: string } | null;
  offered_skill: { name: string } | null;
  requester: { full_name: string; avatar_url: string | null } | null;
  provider: { full_name: string; avatar_url: string | null } | null;
}

export interface CreateExchangeInput {
  requesterId: string;
  providerId: string;
  skillId: string;
  exchangeType: ExchangeType;
  offeredSkillId?: string | null;
  message?: string;
  proposedAt?: string | null;
  durationMinutes?: number;
}

/** Client-side mirror of the DB rules so users get instant feedback. */
export function validateExchangeInput(
  input: CreateExchangeInput,
  credits: number,
  now = new Date(),
): string | null {
  if (input.requesterId === input.providerId) return "You cannot request an exchange with yourself";
  if (!input.skillId) return "Choose a skill to learn";
  if (input.exchangeType === "reciprocal" && !input.offeredSkillId)
    return "Choose a skill you offer in return";
  if (input.exchangeType === "credit" && credits < 1)
    return "You need at least 1 TO Credit for a credit exchange";
  if (input.proposedAt && new Date(input.proposedAt) <= now)
    return "Proposed time must be in the future";
  if ((input.message ?? "").length > 500) return "Message must be 500 characters or less";
  return null;
}

const SELECT = `*, skill:skills!exchange_requests_skill_id_fkey(name), offered_skill:skills!exchange_requests_offered_skill_id_fkey(name),
  requester:profiles!exchange_requests_requester_id_fkey(full_name, avatar_url),
  provider:profiles!exchange_requests_provider_id_fkey(full_name, avatar_url)`;

export async function fetchMyRequests(): Promise<ExchangeRequest[]> {
  if (isDemoMode()) return readDemo().requests;
  const { data, error } = await supabase
    .from("exchange_requests")
    .select(SELECT)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as unknown as ExchangeRequest[];
}

export async function createExchangeRequest(input: CreateExchangeInput) {
  if (isDemoMode()) {
    const state = readDemo();
    const requesterId = activeDemoPersona();
    const partner = demoProfiles().find((p) => p.id === input.providerId);
    const skill = masterSkills.find((s) => s.id === input.skillId);
    const offered = masterSkills.find((s) => s.id === input.offeredSkillId);
    state.requests.unshift({
      id: generateUUID(),
      requester_id: requesterId,
      provider_id: input.providerId,
      skill_id: input.skillId,
      offered_skill_id: input.offeredSkillId ?? null,
      exchange_type: input.exchangeType,
      message: input.message ?? null,
      proposed_at: input.proposedAt ?? null,
      duration_minutes: input.durationMinutes ?? 60,
      status: "pending",
      created_at: new Date().toISOString(),
      skill: skill ? { name: skill.name } : null,
      offered_skill: offered ? { name: offered.name } : null,
      requester: { full_name: state.profile.full_name, avatar_url: null },
      provider: partner ? { full_name: partner.full_name, avatar_url: null } : null,
    });
    writeDemo(state);
    return;
  }
  const { error } = await supabase.from("exchange_requests").insert({
    requester_id: input.requesterId,
    provider_id: input.providerId,
    skill_id: input.skillId,
    exchange_type: input.exchangeType,
    offered_skill_id: input.exchangeType === "reciprocal" ? (input.offeredSkillId ?? null) : null,
    message: input.message?.trim() || null,
    proposed_at: input.proposedAt || null,
    duration_minutes: input.durationMinutes ?? 60,
  });
  if (error) throw error;
}

export async function updateRequestStatus(id: string, status: ExchangeStatus) {
  if (isDemoMode()) {
    const state = readDemo();
    const request = state.requests.find((r) => r.id === id);
    if (!request) throw new Error("Request not found");
    request.status = status;
    if (status === "accepted" || status === "declined")
      state.notifications.unshift({
        id: generateUUID(),
        user_id: request.requester_id,
        title: `Request ${status}`,
        message: `${request.provider?.full_name ?? "Your partner"} ${status} your ${request.skill?.name ?? "skill"} session.`,
        link: "/requests",
        read: false,
        created_at: new Date().toISOString(),
      });
    writeDemo(state);
    return;
  }
  const { error } = await supabase.from("exchange_requests").update({ status }).eq("id", id);
  if (error) throw error;
}
