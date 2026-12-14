import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSessionIceServers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ requestId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: request, error } = await context.supabase
      .from("exchange_requests")
      .select("id, requester_id, provider_id, status")
      .eq("id", data.requestId)
      .maybeSingle();
    if (
      error ||
      !request ||
      request.status !== "accepted" ||
      (request.requester_id !== context.userId && request.provider_id !== context.userId)
    ) {
      return {
        iceServers: [],
        error: "Only participants in an accepted session can join its video call.",
      };
    }
    const { generateSessionIceServers } = await import("./turn-credentials.server");
    return generateSessionIceServers();
  });
