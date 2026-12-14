import { describe, expect, it } from "vitest";
import { skillVerificationStatusLabels, validateSkillEvidence } from "@/lib/skill-verification";

describe("skill verification presentation and evidence rules", () => {
  it("provides a display label for each review status", () => {
    expect(skillVerificationStatusLabels).toEqual({
      unverified: "Unverified",
      pending: "Under AI Review",
      verified: "Verified",
      needs_evidence: "Needs evidence",
      error: "Review unavailable",
    });
  });

  it("requires evidence and accepts http or https proof links", () => {
    expect(validateSkillEvidence("", "   ")).toBe("Add a proof link or describe your experience.");
    expect(validateSkillEvidence("https://github.com/example/project", "")).toBeNull();
    expect(validateSkillEvidence("ftp://example.com/file", "")).toBe("Enter a valid http or https proof link.");
    expect(validateSkillEvidence("not a url", "")).toBe("Enter a valid http or https proof link.");
  });

  it("limits experience notes to 2,000 characters", () => {
    expect(validateSkillEvidence("", "x".repeat(2000))).toBeNull();
    expect(validateSkillEvidence("", "x".repeat(2001))).toBe("Experience notes must be 2,000 characters or fewer.");
  });
});
