import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { verificationInput } from "./skill-verification";

export const verifyTeachingSkill = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => verificationInput.parse(input))
  .handler(async ({ data, context }) => {
    const { reviewTeachingEvidence } = await import("./skill-verification.server");
    return reviewTeachingEvidence(data, context);
  });
