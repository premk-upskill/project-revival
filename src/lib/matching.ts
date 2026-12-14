import { supabase } from "@/integrations/supabase/client";
import { activeDemoPersona, demoProfiles, isDemoMode, readDemo } from "@/lib/mock-data";

export interface MatchedUser {
  id: string;
  fullName: string;
  headline: string | null;
  avatarUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
  toCredits: number;
  availability: string | null;
  matchScore: number;
  isReciprocal: boolean;
  theyCanTeachYou: string[];
  verifiedSkills: string[];
  youCanTeachThem: string[];
  /** All skills this partner teaches (requestable) */
  teachOptions: { id: string; name: string; isVerified?: boolean }[];
  /** Skills the current user teaches (offerable in a reciprocal swap) */
  offerOptions: { id: string; name: string }[];
  explanation: string;
}

interface RawUserSkill {
  id: string;
  user_id: string;
  type: "teach" | "learn";
  proficiency: string;
  verification_status?: string;
  skills: {
    id: string;
    name: string;
    category: string;
  };
}

export async function fetchMatchesForUser(currentUserId: string): Promise<MatchedUser[]> {
  if (isDemoMode()) {
    const mine = readDemo().userSkills;
    const me = activeDemoPersona();
    return demoProfiles()
      .filter((p) => p.id !== me)
      .map((p) => {
        const theirs =
          p.id === "demo-teacher"
            ? [
                { id: "skill-react", name: "React", isVerified: true },
                { id: "skill-typescript", name: "TypeScript", isVerified: false },
              ]
            : [{ id: "skill-design", name: "Graphic Design", isVerified: false }];
        const wanted = p.id === "demo-teacher" ? ["Spanish"] : ["React"];
        const teachOptions = theirs.filter((s) =>
          mine.some((m) => m.type === "learn" && m.skill_id === s.id),
        );
        const reciprocal =
          teachOptions.length > 0 &&
          mine.some((m) => m.type === "teach" && wanted.includes(m.skills.name));
        const offerOptions = mine
          .filter((s) => s.type === "teach" && wanted.includes(s.skills.name))
          .map((s) => ({ id: s.skill_id, name: s.skills.name }));
        const theirTeach = teachOptions.length ? teachOptions : theirs;
        const youTeach = offerOptions;
        const names = (items: { name: string }[]) => items.map((s) => s.name);
        return {
          id: p.id,
          fullName: p.full_name,
          headline: p.headline,
          avatarUrl: null,
          ratingAvg: p.rating_avg,
          ratingCount: p.rating_count,
          toCredits: p.to_credits,
          availability: p.availability,
          matchScore: reciprocal ? 96 : 82,
          isReciprocal: reciprocal,
          theyCanTeachYou: names(theirTeach),
          verifiedSkills: theirTeach.filter((s) => s.isVerified).map((s) => s.name),
          youCanTeachThem: names(youTeach),
          teachOptions: theirTeach,
          offerOptions: mine
            .filter((s) => s.type === "teach")
            .map((s) => ({ id: s.skill_id, name: s.skills.name })),
          explanation: reciprocal
            ? `You can teach ${youTeach[0]?.name ?? "a skill"}, which ${p.full_name} wants to learn, and they can teach you ${theirTeach[0]?.name ?? "a skill"}.`
            : `${p.full_name} can teach you ${theirTeach[0]?.name ?? "a skill"} in exchange for TO Credits.`,
        };
      });
  }
  // 1. Fetch current user's skills
  const { data: mySkills, error: myError } = await supabase
    .from("user_skills")
    .select("id, user_id, type, proficiency, skills(id, name, category)")
    .eq("user_id", currentUserId);

  if (myError || !mySkills) return [];

  const myTeachSkills = (mySkills as unknown as RawUserSkill[]).filter((s) => s.type === "teach");
  const myLearnSkills = (mySkills as unknown as RawUserSkill[]).filter((s) => s.type === "learn");

  // 2. Fetch all other users' skills
  const { data: otherRows, error: otherError } = await supabase.rpc("get_member_skills");

  if (otherError || !otherRows) return [];
  const { data: verificationRows } = await supabase.rpc("get_member_skill_verifications");
  const verificationBySkillId = new Map(
    (verificationRows ?? []).map((row) => [row.user_skill_id, row.verification_status]),
  );
  const otherSkillsData = otherRows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    type: r.type,
    proficiency: r.proficiency,
    verification_status: verificationBySkillId.get(r.id),
    skills: { id: r.skill_id, name: r.skill_name, category: r.skill_category },
  }));

  // Group other users by user_id
  const otherUsersMap = new Map<string, { teach: RawUserSkill[]; learn: RawUserSkill[] }>();
  (otherSkillsData as unknown as RawUserSkill[]).forEach((item) => {
    if (!otherUsersMap.has(item.user_id)) {
      otherUsersMap.set(item.user_id, { teach: [], learn: [] });
    }
    const bucket = otherUsersMap.get(item.user_id)!;
    if (item.type === "teach") bucket.teach.push(item);
    else bucket.learn.push(item);
  });

  const candidateUserIds = Array.from(otherUsersMap.keys());
  if (candidateUserIds.length === 0) return [];

  // 3. Fetch candidate profiles
  const { data: profiles, error: pError } = await supabase.rpc("get_member_profiles", {
    _ids: candidateUserIds,
  });

  if (pError || !profiles) return [];

  const matches: MatchedUser[] = [];

  for (const prof of profiles) {
    const candidateSkills = otherUsersMap.get(prof.id);
    if (!candidateSkills) continue;

    // A. Skills they teach that I want to learn
    const theyCanTeachYou = candidateSkills.teach
      .filter((candTeach) =>
        myLearnSkills.some((myL) => isSkillCompatible(myL.skills.name, candTeach.skills.name)),
      )
      .map((s) => s.skills.name);

    // B. Skills I teach that they want to learn
    const youCanTeachThem = myTeachSkills
      .filter((myTeach) =>
        candidateSkills.learn.some((candL) =>
          isSkillCompatible(myTeach.skills.name, candL.skills.name),
        ),
      )
      .map((s) => s.skills.name);

    // Only include if there is at least one learning connection
    if (theyCanTeachYou.length === 0 && youCanTeachThem.length === 0) {
      continue;
    }

    const isReciprocal = theyCanTeachYou.length > 0 && youCanTeachThem.length > 0;

    // Component Scores (Normalized 0-100)
    // 1. Reciprocal complementarity (weight 0.35)
    const reciprocalScore = isReciprocal ? 100 : 50;

    // 2. Category / semantic overlap (weight 0.20)
    const categoryOverlap = checkCategorySimilarity(mySkills as unknown as RawUserSkill[], [
      ...candidateSkills.teach,
      ...candidateSkills.learn,
    ]);

    // 3. Proficiency fit (weight 0.15)
    const proficiencyScore = calculateProficiencyFit(
      mySkills as unknown as RawUserSkill[],
      candidateSkills,
    );

    // 4. Availability overlap (weight 0.10)
    const availabilityScore = prof.availability ? 90 : 70;

    // 5. Trust / Reputation (weight 0.10)
    const trustScore =
      prof.rating_count > 0 ? Math.min(100, Math.round((prof.rating_avg / 5) * 100)) : 80;

    // 6. Engagement history default (weight 0.10)
    const engagementScore = 75;

    // Master spec weighted formula:
    const finalScore = Math.round(
      0.35 * reciprocalScore +
        0.2 * categoryOverlap +
        0.15 * proficiencyScore +
        0.1 * availabilityScore +
        0.1 * trustScore +
        0.1 * engagementScore,
    );

    // Explainable result text
    let explanation = "";
    if (isReciprocal) {
      explanation = `Direct Match: You can teach ${youCanTeachThem[0]}, which ${prof.full_name} wants to learn, and ${prof.full_name} can teach you ${theyCanTeachYou[0]}!`;
    } else if (theyCanTeachYou.length > 0) {
      explanation = `${prof.full_name} can teach you ${theyCanTeachYou[0]} in exchange for TO Credits.`;
    } else {
      explanation = `You can teach ${youCanTeachThem[0]} to ${prof.full_name} and earn TO Credits.`;
    }

    matches.push({
      id: prof.id,
      fullName: prof.full_name,
      headline: prof.headline,
      avatarUrl: prof.avatar_url ?? null,
      ratingAvg: Number(prof.rating_avg) || 5.0,
      ratingCount: prof.rating_count || 0,
      toCredits: prof.to_credits || 0,
      availability: prof.availability || "Flexible",
      matchScore: Math.min(99, Math.max(50, finalScore)),
      isReciprocal,
      theyCanTeachYou,
      verifiedSkills: candidateSkills.teach
        .filter((s) => s.verification_status === "verified")
        .map((s) => s.skills.name),
      youCanTeachThem,
      teachOptions: candidateSkills.teach.map((s) => ({
        id: s.skills.id,
        name: s.skills.name,
        isVerified: s.verification_status === "verified",
      })),
      offerOptions: myTeachSkills.map((s) => ({ id: s.skills.id, name: s.skills.name })),
      explanation,
    });
  }

  // Sort: Direct reciprocal matches first, then highest score
  return matches.sort((a, b) => {
    if (a.isReciprocal !== b.isReciprocal) return a.isReciprocal ? -1 : 1;
    return b.matchScore - a.matchScore;
  });
}

function isSkillCompatible(skillA: string, skillB: string): boolean {
  const normA = skillA.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normB = skillB.toLowerCase().replace(/[^a-z0-9]/g, "");
  return normA.includes(normB) || normB.includes(normA);
}

function checkCategorySimilarity(userA: RawUserSkill[], userB: RawUserSkill[]): number {
  const catsA = new Set(userA.map((s) => s.skills.category));
  const catsB = new Set(userB.map((s) => s.skills.category));
  let common = 0;
  catsA.forEach((c) => {
    if (catsB.has(c)) common++;
  });
  return common > 0 ? 90 : 60;
}

function calculateProficiencyFit(
  mySkills: RawUserSkill[],
  candSkills: { teach: RawUserSkill[]; learn: RawUserSkill[] },
): number {
  const hasExpertTeacher = candSkills.teach.some(
    (s) => s.proficiency === "expert" || s.proficiency === "advanced",
  );
  return hasExpertTeacher ? 95 : 80;
}
