import { supabase } from "@/integrations/supabase/client";
import { completeDemoExchange, isDemoMode, readDemo } from "@/lib/mock-data";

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
  if (isDemoMode()) {
    const state = readDemo();
    return state.transactions.filter((t) => t.user_id === state.profile.id);
  }
  const { data, error } = await supabase
    .from("credit_transactions")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching transactions:", error);
    return [];
  }
  return data as unknown as CreditTransaction[];
}

export function validateRating(rating: number): string | null {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return "Rating must be between 1 and 5";
  return null;
}

/** Completes the session in one atomic database step (credit move + ledger + review + rating). */
export async function submitReviewAndComplete(params: {
  requestId: string;
  rating: number;
  comment: string;
}) {
  const err = validateRating(params.rating);
  if (err) throw new Error(err);
  if (isDemoMode()) {
    completeDemoExchange(params.requestId, params.rating, params.comment);
    return;
  }
  const { error } = await supabase.rpc("complete_exchange", {
    _request_id: params.requestId,
    _rating: params.rating,
    _comment: params.comment,
  });
  if (error) throw new Error(error.message);
}
