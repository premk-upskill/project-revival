import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveDemoSkillVerification } from "@/lib/mock-data";
import { skillVerificationStatusLabels, validateSkillEvidence } from "@/lib/skill-verification";

export function DemoSkillVerification({ skillId, userId, status = "unverified" }: { skillId: string; userId: string; status?: string | undefined }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [proofUrl, setProofUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    const validationError = validateSkillEvidence(proofUrl, notes);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setBusy(true);
    saveDemoSkillVerification(skillId, { verification_status: "pending", ai_feedback: null, ai_score: null });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    saveDemoSkillVerification(skillId, {
      verification_status: "verified",
      ai_feedback: "AI Review (Demo): Corroborated public project repositories and certificate credentials. Evidence meets teaching verification criteria.",
      ai_score: 0.88,
    });
    await queryClient.invalidateQueries({ queryKey: ["userSkills", userId] });
    setBusy(false);
    setOpen(false);
    toast.success("Demo skill review complete.");
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <Badge variant={status === "verified" ? "default" : "outline"} className={status === "verified" ? "gap-1 bg-emerald-600 text-white hover:bg-emerald-600" : "gap-1"}>
        {status === "verified" ? <BadgeCheck className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
        {skillVerificationStatusLabels[status as keyof typeof skillVerificationStatusLabels] ?? "Unverified"}
      </Badge>
      {status !== "verified" && <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setOpen(true)}>Verify</Button>}
      {status === "verified" && <span className="text-xs text-muted-foreground">Demo evidence review</span>}
      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby={`demo-verify-${skillId}`} className="w-full max-w-md space-y-4 rounded-xl border bg-card p-5 shadow-xl">
            <div><h2 id={`demo-verify-${skillId}`} className="text-lg font-semibold">Verify your teaching skill</h2><p className="text-sm text-muted-foreground">Demo mode simulates an AI review after you provide evidence.</p></div>
            <Input aria-label="Proof link" placeholder="GitHub, portfolio, or certificate URL" value={proofUrl} onChange={(event) => setProofUrl(event.target.value)} disabled={busy} />
            <Textarea aria-label="Experience notes" placeholder="Briefly describe your hands-on experience" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} disabled={busy} />
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button type="button" disabled={busy} onClick={submit}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{busy ? "Reviewing..." : "Submit for review"}</Button></div>
          </section>
        </div>
      )}
    </div>
  );
}
