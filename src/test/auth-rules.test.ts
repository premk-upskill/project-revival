import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/auth-schemas";
import { safeRedirect } from "@/lib/auth";

const ok = {
  fullName: "Asha Rao",
  email: "a@b.co",
  password: "secret123",
  confirmPassword: "secret123",
};

describe("registration rules", () => {
  it("accepts valid input", () => expect(registerSchema.safeParse(ok).success).toBe(true));
  it("rejects mismatched passwords", () =>
    expect(registerSchema.safeParse({ ...ok, confirmPassword: "other1234" }).success).toBe(false));
  it("rejects passwords under 8 chars", () =>
    expect(
      registerSchema.safeParse({ ...ok, password: "abc12", confirmPassword: "abc12" }).success,
    ).toBe(false));
});

describe("safeRedirect", () => {
  it("blocks external urls", () => expect(safeRedirect("//evil.com")).toBe("/dashboard"));
  it("keeps internal paths", () => expect(safeRedirect("/dashboard?x=1")).toBe("/dashboard?x=1"));
});
