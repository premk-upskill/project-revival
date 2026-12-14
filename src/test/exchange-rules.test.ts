import { describe, expect, it } from "vitest";
import { validateExchangeInput } from "@/lib/exchanges";

const base = { requesterId: "a", providerId: "b", skillId: "s", exchangeType: "credit" as const };
const now = new Date("2026-10-31T00:00:00Z");

describe("exchange request rules", () => {
  it("rejects requesting yourself", () => {
    expect(validateExchangeInput({ ...base, providerId: "a" }, 5, now)).toMatch(/yourself/);
  });
  it("credit exchange needs at least 1 credit", () => {
    expect(validateExchangeInput(base, 0, now)).toMatch(/1 TO Credit/);
    expect(validateExchangeInput(base, 1, now)).toBeNull();
  });
  it("reciprocal swap needs an offered skill", () => {
    expect(validateExchangeInput({ ...base, exchangeType: "reciprocal" }, 0, now)).toMatch(
      /in return/,
    );
  });
  it("proposed time must be in the future", () => {
    expect(validateExchangeInput({ ...base, proposedAt: "2026-10-30T00:00:00Z" }, 5, now)).toMatch(
      /future/,
    );
  });
});
