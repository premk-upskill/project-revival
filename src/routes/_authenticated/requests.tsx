import { CompleteReviewDialog } from "@/components/exchange/CompleteReviewDialog";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Calendar, Clock, Coins, Inbox, Send, Video } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import {
  fetchMyRequests,
  updateRequestStatus,
  type ExchangeRequest,
  type ExchangeStatus,
} from "@/lib/exchanges";

export const Route = createFileRoute("/_authenticated/requests")({
  head: () => ({
    meta: [
      { title: "Exchange Requests | TRADEOFF" },
      { name: "description", content: "Manage incoming and outgoing skill exchange requests." },
    ],
  }),
  component: RequestsPage,
});

const statusStyles: Record<ExchangeStatus, string> = {
  pending: "border-violet-400/20 bg-violet-400/10 text-violet-200",
  accepted: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  declined: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
  completed: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

function RequestsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"all" | "incoming" | "outgoing" | "active" | "completed">(
    "incoming",
  );
  const {
    data = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["requests", user?.id],
    queryFn: fetchMyRequests,
    enabled: !!user,
  });

  const incoming = data.filter((r) => r.provider_id === user?.id);
  const outgoing = data.filter((r) => r.requester_id === user?.id);
  const list = data.filter((r) => {
    if (tab === "incoming") return r.provider_id === user?.id;
    if (tab === "outgoing") return r.requester_id === user?.id;
    if (tab === "active") return r.status === "accepted";
    if (tab === "completed") return r.status === "completed";
    return true;
  });
  const tabs = [
    ["all", "All", data.length],
    ["incoming", "Incoming", incoming.length],
    ["outgoing", "Outgoing", outgoing.length],
    ["active", "Active", data.filter((r) => r.status === "accepted").length],
    ["completed", "Completed", data.filter((r) => r.status === "completed").length],
  ] as const;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-foreground">Exchange Requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accept, decline or cancel skill exchanges.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label, count]) => (
          <Button
            key={key}
            variant={tab === key ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(key)}
            className="gap-1.5"
          >
            {key === "incoming" ? (
              <Inbox className="h-3.5 w-3.5" />
            ) : key === "outgoing" ? (
              <Send className="h-3.5 w-3.5" />
            ) : null}
            {label}
            <Badge variant="secondary" className="ml-1 px-1.5 py-0">
              {count}
            </Badge>
          </Button>
        ))}
      </div>
      {error && (
        <p className="text-sm text-destructive">
          Could not load requests: {(error as Error).message}
        </p>
      )}
      {isLoading && <Skeleton className="h-32 w-full rounded-2xl" />}

      {!isLoading && list.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="font-semibold">No {tab === "all" ? "exchange" : tab} requests yet</p>
          <Button className="mt-4" size="sm" asChild>
            <Link to="/matches">Find matches</Link>
          </Button>
        </div>
      )}

      <div className="space-y-4">
        {list.map((r) => (
          <RequestCard key={r.id} r={r} incoming={r.provider_id === user?.id} />
        ))}
      </div>
    </main>
  );
}

function RequestCard({ r, incoming }: { r: ExchangeRequest; incoming: boolean }) {
  const qc = useQueryClient();
  const other = incoming ? r.requester : r.provider;
  const [reviewOpen, setReviewOpen] = useState(false);
  const m = useMutation({
    mutationFn: (s: ExchangeStatus) => updateRequestStatus(r.id, s),
    onSuccess: (_d, s) => {
      toast.success(`Request ${s}`);
      qc.invalidateQueries({ queryKey: ["requests"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">{incoming ? "From" : "To"}</p>
          <p className="text-lg font-bold">{other?.full_name || "TRADEOFF member"}</p>
        </div>
        <Badge className={`capitalize ${statusStyles[r.status]}`} variant="outline">
          {r.status}
        </Badge>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold text-primary">
          {incoming ? "Wants to learn" : "Learning"}: {r.skill?.name}
        </span>
        {r.exchange_type === "reciprocal" ? (
          <span className="inline-flex items-center gap-1">
            <ArrowRightLeft className="h-3.5 w-3.5" /> Swap for {r.offered_skill?.name}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <Coins className="h-3.5 w-3.5" /> 1 TO Credit
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
        {r.proposed_at && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(r.proposed_at).toLocaleString()}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {r.duration_minutes} min
        </span>
      </div>
      {r.message && <p className="mt-3 rounded-lg bg-secondary/60 p-3 text-sm">{r.message}</p>}

      <div className="mt-4 flex justify-end gap-2">
        {r.status === "accepted" && (
          <>
            <Button size="sm" asChild className="gap-1.5">
              <Link to="/session/$requestId" params={{ requestId: r.id }}>
                <Video className="h-3.5 w-3.5" />
                Join Video Session
              </Link>
            </Button>
            <Button size="sm" onClick={() => setReviewOpen(true)}>
              Complete & review
            </Button>
            <CompleteReviewDialog
              open={reviewOpen}
              onOpenChange={setReviewOpen}
              requestId={r.id}
              revieweeName={other?.full_name || "your partner"}
              onSuccess={() => {
                qc.invalidateQueries({ queryKey: ["requests"] });
                qc.invalidateQueries({ queryKey: ["wallet-transactions"] });
                qc.invalidateQueries({ queryKey: ["profile"] });
              }}
            />
          </>
        )}

        {incoming && r.status === "pending" && (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={m.isPending}
              onClick={() => m.mutate("declined")}
            >
              Decline
            </Button>
            <Button size="sm" disabled={m.isPending} onClick={() => m.mutate("accepted")}>
              Accept
            </Button>
          </>
        )}
        {!incoming && (r.status === "pending" || r.status === "accepted") && (
          <Button
            size="sm"
            variant="outline"
            disabled={m.isPending}
            onClick={() => m.mutate("cancelled")}
          >
            Cancel request
          </Button>
        )}
      </div>
    </div>
  );
}
