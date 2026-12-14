import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Field({
  id,
  label,
  error,
  ...props
}: { id: string; label: string; error?: string | undefined } & ComponentProps<"input">) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} aria-invalid={!!error} className="h-11 bg-card" {...props} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
