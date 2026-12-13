import { describe, it, expect } from "vitest";
import { validateRating } from "@/lib/wallet";

describe("review rating rules", () => {
  it("accepts ratings 1 to 5", () => {
    expect(validateRating(1)).toBeNull();
    expect(validateRating(5)).toBeNull();
  });
  it("rejects 0 and 6", () => {
    expect(validateRating(0)).not.toBeNull();
    expect(validateRating(6)).not.toBeNull();
  });
  it("rejects fractional ratings", () => {
    expect(validateRating(3.5)).not.toBeNull();
  });
});
