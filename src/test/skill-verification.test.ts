import { describe, expect, it } from "vitest";
import {
  decideVerification,
  evidenceUrl,
  verificationInput,
  verificationLabel,
} from "@/lib/skill-verification";

const good = {
  score: 0.9,
  relevant: true,
  name_matches: true,
  public_evidence_found: true,
  summary: "Relevant evidence",
  sources: ["https://github.com/test/project"],
};
const baseInput = {
  userSkillId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
  links: ["https://github.com/test/project"],
  notes: "I built production React projects for several years.",
  certificatePath: null,
};

describe("teaching evidence rules", () => {
  it("labels all review statuses", () => {
    expect(verificationLabel("unverified")).toBe("Unverified");
    expect(verificationLabel("pending")).toBe("Under AI Review");
    expect(verificationLabel("verified")).toBe("Verified");
    expect(verificationLabel("needs_evidence")).toBe("Needs evidence");
    expect(verificationLabel("error")).toBe("Review unavailable");
  });

  it("requires evidence and limits notes to 2,000 characters", () => {
    expect(verificationInput.safeParse({ ...baseInput, links: [] }).success).toBe(false);
    expect(verificationInput.safeParse({ ...baseInput, notes: "x".repeat(2001) }).success).toBe(
      false,
    );
    expect(verificationInput.safeParse({ ...baseInput, notes: "x".repeat(2000) }).success).toBe(
      true,
    );
  });

  it("rejects unsafe and lookalike proof hosts", () => {
    for (const url of [
      "http://github.com/test/project",
      "https://github.com.evil.test/a",
      "https://127.0.0.1/a",
      "https://user:pass@github.com/a",
      "https://github.com:444/a",
    ]) {
      expect(evidenceUrl.safeParse(url).success).toBe(false);
    }
  });

  it("accepts supported professional and certificate links", () => {
    for (const url of [
      "https://github.com/test/project",
      "https://www.linkedin.com/in/test",
      "https://www.credly.com/badges/test",
    ]) {
      expect(evidenceUrl.safeParse(url).success).toBe(true);
    }
  });

  it("requires corroboration and strong, relevant evidence", () => {
    expect(decideVerification(good, false)).toBe("needs_evidence");
    expect(decideVerification({ ...good, name_matches: false }, true)).toBe("needs_evidence");
    expect(decideVerification({ ...good, relevant: false }, true)).toBe("needs_evidence");
    expect(decideVerification({ ...good, public_evidence_found: false }, true)).toBe(
      "needs_evidence",
    );
    expect(decideVerification({ ...good, score: 0.79 }, true)).toBe("needs_evidence");
    expect(decideVerification(good, true)).toBe("verified");
  });
});
