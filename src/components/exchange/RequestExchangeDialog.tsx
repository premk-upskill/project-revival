import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, useProfile } from "@/lib/auth";
import type { MatchedUser } from "@/lib/matching";
import { createExchangeRequest, validateExchangeInput, type ExchangeType } from "@/lib/exchanges";

const selectCls =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function RequestExchangeDialog({ match }: { match: MatchedUser }) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ExchangeType>(match.isReciprocal ? "reciprocal" : "credit");
  const [skillId, setSkillId] = useState(match.teachOptions[0]?.id ?? "");
  const [offeredId, setOfferedId] = useState(match.offerOptions[0]?.id ?? "");
  const [proposedAt, setProposedAt] = useState("");
  const [duration, setDuration] = useState(60);
  const [message, setMessage] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const input = {
        requesterId: user!.id,
        providerId: match.id,
        skillId,
        exchangeType: type,
        offeredSkillId: offeredId,
        message,
        proposedAt: proposedAt ? new Date(proposedAt).toISOString() : null,
        durationMinutes: duration,
      };
      const v = validateExchangeInput(input, profile?.to_credits ?? 0);
      if (v) throw new Error(v);
      await createExchangeRequest(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requests"] });
      toast.success(`Request sent to ${match.fullName}`);
      setOpen(false);
      navigate({ to: "/requests" });
    },
    onError: (e: Error) => setErr(e.message),
  });

  if (match.teachOptions.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setErr(null); }}>
      <DialogTrigger asChild>
        <Button size="sm" className="w-full sm:w-auto">
          Request Exchange <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request an exchange with {match.fullName}</DialogTitle>
          <DialogDescription>They'll be able to accept or decline from their Requests page.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => { e.preventDefault(); setErr(null); mutation.mutate(); }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="skill">Skill you want to learn</Label>
            <select id="skill" className={selectCls} value={skillId} onChange={(e) => setSkillId(e.target.value)}>
              {match.teachOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Exchange type</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant={type === "reciprocal" ? "default" : "outline"} size="sm"
                disabled={match.offerOptions.length === 0} onClick={() => setType("reciprocal")}>Skill swap</Button>
              <Button type="button" variant={type === "credit" ? "default" : "outline"} size="sm"
                onClick={() => setType("credit")}>Pay 1 TO Credit</Button>
            </div>
            {type === "credit" && (
              <p className="text-xs text-muted-foreground">You have {profile?.to_credits ?? 0} TO Credits. Credits move only after the session is completed.</p>
            )}
          </div>
          {type === "reciprocal" && (
            <div className="space-y-1.5">
              <Label htmlFor="offer">Skill you teach in return</Label>
              <select id="offer" className={selectCls} value={offeredId} onChange={(e) => setOfferedId(e.target.value)}>
                {match.offerOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="when">Proposed time</Label>
              <Input id="when" type="datetime-local" value={proposedAt} onChange={(e) => setProposedAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dur">Duration</Label>
              <select id="dur" className={selectCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {[30, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="msg">Message</Label>
            <Textarea id="msg" maxLength={500} rows={3} value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="Say hi and share what you'd like to learn..." />
          </div>
          {err && <p className="text-sm font-medium text-destructive" role="alert">{err}</p>}
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Sending..." : "Send request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
