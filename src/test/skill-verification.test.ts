import { describe, expect, it } from "vitest";
import { decideVerification, verificationInput, evidenceUrl } from "@/lib/skill-verification";
const good = { score: 0.9, relevant: true, name_matches: true, public_evidence_found: true, summary: "Relevant evidence", sources: ["https://github.com/test/project"] };
describe("teaching evidence rules", () => {
  it("requires evidence when submitting a teaching review", () => expect(verificationInput.safeParse({ userSkillId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa", links: [], notes: "I have built several projects", certificatePath: null }).success).toBe(false));
  it("rejects unsafe and lookalike proof hosts", () => { for (const url of ["http://github.com/test/project", "https://github.com.evil.test/a", "https://127.0.0.1/a", "https://user:pass@github.com/a", "https://github.com:444/a"]) expect(evidenceUrl.safeParse(url).success).toBe(false); });
  it("accepts supported professional and certificate links", () => { for (const url of ["https://github.com/test/project", "https://www.linkedin.com/in/test", "https://www.credly.com/badges/test"]) expect(evidenceUrl.safeParse(url).success).toBe(true); });
  it("requires independent corroboration", () => expect(decideVerification(good, false)).toBe("needs_evidence"));
  it("does not approve mismatched names", () => expect(decideVerification({ ...good, name_matches: false }, true)).toBe("needs_evidence"));
  it("does not approve unrelated skills", () => expect(decideVerification({ ...good, relevant: false }, true)).toBe("needs_evidence"));
  it("does not approve inaccessible sources", () => expect(decideVerification({ ...good, public_evidence_found: false }, true)).toBe("needs_evidence"));
  it("requires strong evidence", () => expect(decideVerification({ ...good, score: 0.79 }, true)).toBe("needs_evidence"));
  it("approves corroborated relevant evidence", () => expect(decideVerification(good, true)).toBe("verified"));
});
