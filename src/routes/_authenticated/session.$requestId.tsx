import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { VideoSessionRoom } from "@/components/session/VideoSessionRoom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { fetchMyRequests } from "@/lib/exchanges";

export const Route = createFileRoute("/_authenticated/session/$requestId")({
  head: () => ({
    meta: [
      { title: "Exchange Session | TRADEOFF" },
      { name: "description", content: "Your TRADEOFF skill exchange session room." },
    ],
  }),
  component: SessionPage,
});

function SessionPage() {
  const { requestId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    data: requests = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["requests", user?.id],
    queryFn: fetchMyRequests,
    enabled: !!user,
  });

  const request = requests.find((item) => item.id === requestId);
  const isParticipant =
    !!user && !!request && (request.requester_id === user.id || request.provider_id === user.id);

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
        <Skeleton className="h-12 w-12 rounded-full" />
        <Skeleton className="h-6 w-52" />
        <p className="text-sm text-muted-foreground">Loading your exchange session…</p>
      </main>
    );
  }

  if (error || !request || !isParticipant || request.status !== "accepted") {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-md flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display text-2xl font-semibold">Session unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {error
            ? "We could not load your exchange request."
            : "This session is available to its participants after the request is accepted."}
        </p>
        <Button asChild className="mt-5">
          <Link to="/requests">Return to requests</Link>
        </Button>
      </main>
    );
  }

  return (
    <VideoSessionRoom
      request={request}
      currentUserId={user?.id}
      onSessionCompleted={() => {
        queryClient.invalidateQueries({ queryKey: ["requests"] });
        queryClient.invalidateQueries({ queryKey: ["wallet-transactions"] });
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        void navigate({ to: "/requests" });
      }}
    />
  );
}
