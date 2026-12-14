import { useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitReviewAndComplete } from "@/lib/wallet";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: string;
  revieweeName: string;
  onSuccess: () => void;
}

export function CompleteReviewDialog({
  open,
  onOpenChange,
  requestId,
  revieweeName,
  onSuccess,
}: Props) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    try {
      await submitReviewAndComplete({ requestId, rating, comment });
      toast.success("Session completed and feedback submitted!");
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Session & Leave Review</DialogTitle>
          <DialogDescription>
            Rate your exchange with{" "}
            <span className="font-semibold text-foreground">{revieweeName}</span> to release credit
            and update their rating.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs uppercase font-medium text-muted-foreground">
              Select Rating
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 rounded-md hover:bg-secondary transition"
                >
                  <Star
                    className={`h-7 w-7 transition ${
                      star <= rating ? "fill-sky-300 text-sky-300" : "text-muted-foreground"
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-sm font-semibold">{rating} of 5 Stars</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Feedback / Comment
            </label>
            <Textarea
              placeholder="How was the session? Did you learn something new?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={400}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm & Complete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
