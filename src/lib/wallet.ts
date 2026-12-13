import { supabase } from "@/integrations/supabase/client";
import { DEMO_ID, isDemoMode, readDemo, writeDemo } from "@/lib/mock-data";

export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  transaction_type: "welcome_bonus" | "session_earned" | "session_spent" | "refund";
  reference_id: string | null;
  description: string;
  created_at: string;
}

export interface Review {
  id: string;
  request_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: { full_name: string; avatar_url: string | null } | null;
}

export async function fetchMyTransactions(): Promise<CreditTransaction[]> {
  if (isDemoMode()) return readDemo().transactions;
  const { data, error } = await supabase
    .from("credit_transactions" as any)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching transactions:", error);
    return [];
  }
  return data as unknown as CreditTransaction[];
}

export function validateRating(rating: number): string | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return "Rating must be between 1 and 5";
  return null;
}

/** Completes the session in one atomic database step (credit move + ledger + review + rating). */
export async function submitReviewAndComplete(params: { requestId: string; rating: number; comment: string }) {
  const err = validateRating(params.rating);
  if (err) throw new Error(err);
  if (isDemoMode()) {
    const state = readDemo(); const request = state.requests.find((r) => r.id === params.requestId);
    if (!request || request.status !== "accepted") throw new Error("Only accepted sessions can be completed");
    request.status = "completed";
    if (request.exchange_type === "credit") {
      const amount = request.requester_id === DEMO_ID ? -1 : 1;
      if (state.profile.to_credits + amount < 0) throw new Error("Not enough TO Credits");
      state.profile.to_credits += amount;
      state.transactions.unshift({ id: crypto.randomUUID(), user_id: DEMO_ID, amount, transaction_type: amount < 0 ? "session_spent" : "session_earned", reference_id: request.id, description: amount < 0 ? `Session: ${request.skill?.name}` : `Taught ${request.skill?.name}`, created_at: new Date().toISOString() });
    }
    state.profile.rating_count += 1;
    state.profile.rating_avg = Number(((state.profile.rating_avg * (state.profile.rating_count - 1) + params.rating) / state.profile.rating_count).toFixed(2));
    writeDemo(state); return;
  }
  const { error } = await supabase.rpc("complete_exchange", {
    _request_id: params.requestId,
    _rating: params.rating,
    _comment: params.comment,
  });
  if (error) throw new Error(error.message);
}
