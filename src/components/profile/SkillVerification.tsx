import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { verifyTeachingSkill } from "@/lib/skill-verification.functions";
import { verificationInput, verificationLabel } from "@/lib/skill-verification";
import { isDemoMode, saveDemoSkillVerification } from "@/lib/mock-data";

export function SkillVerification({
  skillId,
  skillName,
  userId,
  status,
  feedback,
  initiallyOpen = false,
}: {
  skillId: string;
  skillName: string;
  userId: string;
  status?: string | undefined;
  feedback?: string | null | undefined;
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const [links, setLinks] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const review = useServerFn(verifyTeachingSkill);
  const { data: previous } = useQuery({
    queryKey: ["skillVerification", skillId],
    enabled: !isDemoMode(),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("skill_verifications")
        .select("feedback, proof_links, proof_notes, certificate_path, status")
        .eq("user_skill_id", skillId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const mutation = useMutation({
    mutationFn: async () => {
      setError("");
      if (
        file &&
        (file.size > 5 * 1024 * 1024 ||
          !["image/png", "image/jpeg", "image/webp"].includes(file.type))
      )
        throw new Error("Choose a PNG, JPEG, or WebP certificate image under 5 MB.");
      const proofLinks = (links || previous?.proof_links.join("\n") || "")
        .split(/\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const parsed = verificationInput.safeParse({
        userSkillId: skillId,
        links: proofLinks,
        notes: notes || previous?.proof_notes || "",
        certificatePath: file ? `${userId}/certificate` : (previous?.certificate_path ?? null),
      });
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "Check your evidence.");
      if (isDemoMode()) {
        saveDemoSkillVerification(skillId, {
          verification_status: "pending",
          ai_feedback: null,
          ai_score: null,
        });
        await queryClient.invalidateQueries({ queryKey: ["userSkills", userId] });
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const feedback =
          "AI Review (Demo): Corroborated public project repositories and certificate credentials. Evidence meets teaching verification criteria.";
        saveDemoSkillVerification(skillId, {
          verification_status: "verified",
          ai_feedback: feedback,
          ai_score: 0.88,
        });
        return { status: "verified", feedback };
      }
      let certificatePath = previous?.certificate_path ?? null;
      if (file) {
        const extension =
          file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        certificatePath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("skill-evidence")
          .upload(certificatePath, file, { contentType: file.type });
        if (uploadError) throw new Error("Certificate upload failed. Please try again.");
      }
      const result = await review({ data: { ...parsed.data, certificatePath } });
      if (result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Evidence review finished");
      setFile(null);
    },
    onError: (e: Error) => setError(e.message),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["userSkills", userId] });
      queryClient.invalidateQueries({ queryKey: ["skillVerification", skillId] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <p className="text-xs font-medium">
        {verificationLabel(mutation.isPending ? "pending" : status)}
      </p>
      {(feedback || previous?.feedback) && (
        <p className="text-xs text-muted-foreground">{feedback || previous?.feedback}</p>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={mutation.isPending}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        {open ? "Hide evidence form" : `Verify ${skillName}`}
      </Button>
      {open && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            AI reviews public evidence, not your identity or teaching ability. A certificate image
            alone cannot prove authenticity. Private or blocked pages may need another proof link.
            Your uploads and notes stay private.
          </p>
          <label className="block text-xs font-medium" htmlFor={`proof-${skillId}`}>
            Proof links (up to 3, one per line)
          </label>
          <Textarea
            id={`proof-${skillId}`}
            value={links}
            onChange={(e) => setLinks(e.target.value)}
            placeholder={
              previous?.proof_links.join("\n") ||
              "GitHub project, LinkedIn profile, Credly badge, or Coursera certificate"
            }
            maxLength={3000}
            disabled={mutation.isPending}
          />
          <label className="block text-xs font-medium" htmlFor={`certificate-${skillId}`}>
            Certificate image (optional, up to 5 MB)
          </label>
          <Input
            id={`certificate-${skillId}`}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={mutation.isPending}
          />
          <label className="block text-xs font-medium" htmlFor={`notes-${skillId}`}>
            Explain your experience and contribution
          </label>
          <Textarea
            id={`notes-${skillId}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              previous?.proof_notes ||
              "Describe what you built or learned and how the proof relates to this skill."
            }
            maxLength={2000}
            disabled={mutation.isPending}
          />
          <p className="text-xs text-muted-foreground">
            Submitted evidence is sent to the AI review service. Only share information you have
            permission to submit.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || status === "pending"}
          >
            {mutation.isPending ? "Reviewing evidence…" : "Submit for AI review"}
          </Button>
          {mutation.isPending && (
            <p role="status" className="text-xs text-muted-foreground">
              Checking your evidence. Please keep this page open.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
