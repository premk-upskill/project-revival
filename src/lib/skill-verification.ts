import { z } from "zod";

export const evidenceHosts = [
  "github.com",
  "www.linkedin.com",
  "linkedin.com",
  "www.credly.com",
  "credly.com",
  "www.coursera.org",
  "coursera.org",
];
export const evidenceUrl = z
  .string()
  .trim()
  .max(1000)
  .url()
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      evidenceHosts.includes(url.hostname) &&
      url.pathname !== "/"
    );
  }, "Use an HTTPS GitHub, LinkedIn, Credly, or Coursera proof link.");
export const verificationInput = z
  .object({
    userSkillId: z.string().uuid(),
    links: z.array(evidenceUrl).max(3),
    notes: z
      .string()
      .trim()
      .min(20, "Explain your experience in at least 20 characters.")
      .max(2000),
    certificatePath: z.string().max(300).nullable(),
  })
  .refine(
    (v) => v.links.length > 0 || !!v.certificatePath,
    "Add a proof link or a certificate image.",
  );
export const reviewResult = z.object({
  score: z.number().min(0).max(1),
  relevant: z.boolean(),
  name_matches: z.boolean(),
  public_evidence_found: z.boolean(),
  summary: z.string().min(1).max(1200),
  sources: z.array(evidenceUrl).max(3),
});
export function decideVerification(result: z.infer<typeof reviewResult>, corroborated: boolean) {
  return corroborated &&
    result.public_evidence_found &&
    result.relevant &&
    result.name_matches &&
    result.score >= 0.8
    ? "verified"
    : "needs_evidence";
}
export function verificationLabel(status: string | undefined) {
  return (
    (
      {
        verified: "Verified",
        pending: "Under AI Review",
        needs_evidence: "Needs evidence",
        error: "Review unavailable",
      } as Record<string, string>
    )[status ?? ""] ?? "Unverified"
  );
}
