import { supabase } from "@/integrations/supabase/client";
import { isDemoMode, masterSkills, readDemo, writeDemo } from "@/lib/mock-data";
import { generateUUID } from "@/lib/utils";

export type MasterSkill = {
  id: string;
  name: string;
  category: string;
  description: string | null;
};

export type UserSkill = {
  id: string;
  user_id: string;
  skill_id: string;
  type: "teach" | "learn";
  proficiency: "beginner" | "intermediate" | "advanced";
  description: string | null;
  verification_status?: string;
  ai_feedback?: string | null;
  ai_score?: number | null;
  skills: MasterSkill;
};

export async function fetchMasterSkills(): Promise<MasterSkill[]> {
  if (isDemoMode()) return masterSkills;
  const { data, error } = await supabase
    .from("skills")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data as unknown as MasterSkill[]) || [];
}

export async function fetchUserSkills(userId: string): Promise<UserSkill[]> {
  if (isDemoMode()) return readDemo().userSkills.filter((s) => s.user_id === userId);
  const { data, error } = await supabase
    .from("user_skills")
    .select("*, skills:skill_id(*)")
    .eq("user_id", userId);
  if (error) throw error;
  return (data as unknown as UserSkill[]) || [];
}

export async function addUserSkill(params: {
  userId: string;
  skillId: string;
  type: "teach" | "learn";
  proficiency: "beginner" | "intermediate" | "advanced";
  description?: string;
}) {
  if (isDemoMode()) {
    const state = readDemo();
    const skill = masterSkills.find((s) => s.id === params.skillId);
    if (!skill) throw new Error("Choose a skill from the catalog");
    if (state.userSkills.some((s) => s.skill_id === params.skillId && s.type === params.type))
      throw new Error("Skill already added");
    state.userSkills.push({
      id: generateUUID(),
      user_id: params.userId,
      skill_id: params.skillId,
      type: params.type,
      proficiency: params.proficiency,
      description: params.description ?? null,
      skills: skill,
    });
    writeDemo(state);
    return state.userSkills[state.userSkills.length - 1]?.id;
  }
  const { data, error } = await supabase
    .from("user_skills")
    .insert({
      user_id: params.userId,
      skill_id: params.skillId,
      type: params.type,
      proficiency: params.proficiency,
      description: params.description || null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function removeUserSkill(userSkillId: string) {
  if (isDemoMode()) {
    const state = readDemo();
    state.userSkills = state.userSkills.filter((s) => s.id !== userSkillId);
    writeDemo(state);
    return;
  }
  const { error } = await supabase.from("user_skills").delete().eq("id", userSkillId);
  if (error) throw error;
}
