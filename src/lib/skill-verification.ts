export type SkillVerificationStatus = "unverified" | "pending" | "verified" | "needs_evidence" | "error";

export const skillVerificationStatusLabels: Record<SkillVerificationStatus, string> = {
  unverified: "Unverified",
  pending: "Under AI Review",
  verified: "Verified",
  needs_evidence: "Needs evidence",
  error: "Review unavailable",
};

export function validateSkillEvidence(proofUrl: string, notes: string): string | null {
  if (!proofUrl.trim() && !notes.trim()) return "Add a proof link or describe your experience.";
  if (proofUrl.trim()) {
    try {
      const url = new URL(proofUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") return "Enter a valid http or https proof link.";
    } catch { return "Enter a valid http or https proof link."; }
  }
  if (notes.length > 2000) return "Experience notes must be 2,000 characters or fewer.";
  return null;
}
