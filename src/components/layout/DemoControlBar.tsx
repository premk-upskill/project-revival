import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  activeDemoPersona,
  isDemoMode,
  resetDemo,
  switchDemoPersona,
  type PersonaId,
} from "@/lib/mock-data";

export function DemoControlBar() {
  const [open, setOpen] = useState(false);
  const [, refresh] = useState(0);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  if (!isDemoMode()) return null;
  const active = activeDemoPersona();
  const changePersona = (id: PersonaId) => {
    switchDemoPersona(id);
    refresh((n) => n + 1);
    queryClient.invalidateQueries();
  };
  const reset = () => {
    resetDemo();
    refresh((n) => n + 1);
    queryClient.clear();
    toast.success("Demo reset to its initial sample data.");
  };
  const exit = () => {
    localStorage.removeItem("tradeoff-demo-mode");
    localStorage.removeItem("tradeoff-active-persona");
    localStorage.removeItem("tradeoff-demo-data-v1");
    queryClient.clear();
    navigate({ to: "/login", replace: true });
  };
  return (
    <section className="sticky top-0 z-50 border-b border-sky-400/20 bg-sky-950/95 text-sky-100 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-sky-400/15 px-2.5 py-1 font-bold text-sky-200">
            Demo Mode Active
          </span>
          <span className="hidden sm:inline">Persona:</span>
          <div className="flex gap-1" role="group" aria-label="Switch demo persona">
            <Button
              size="sm"
              variant={active === "demo-learner" ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => changePersona("demo-learner")}
            >
              Alex Morgan · Learner
            </Button>
            <Button
              size="sm"
              variant={active === "demo-teacher" ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => changePersona("demo-teacher")}
            >
              Jamie Chen · Teacher
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            <BookOpen className="mr-1 h-3.5 w-3.5" />
            Walkthrough
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={reset}>
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            Reset Demo
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={exit}>
            <X className="mr-1 h-3.5 w-3.5" />
            Exit Demo
          </Button>
        </div>
      </div>
      {open && (
        <ol className="mx-auto max-w-6xl list-decimal space-y-1 px-10 pb-3 text-xs sm:px-12">
          <li>
            <span className="font-semibold">As Alex:</span> Explore{" "}
            <Link className="underline" to="/matches">
              /matches
            </Link>
            , find Jamie Chen, and request a 1-hour React session.
          </li>
          <li>
            <span className="font-semibold">Switch to Jamie:</span> Open{" "}
            <Link className="underline" to="/requests">
              /requests
            </Link>
            , accept Alex’s pending request, then complete the session and review.
          </li>
          <li>
            <span className="font-semibold">Switch back to Alex:</span> Check{" "}
            <Link className="underline" to="/wallet">
              /wallet
            </Link>{" "}
            to inspect the atomic 1-credit transfer and review.
          </li>
        </ol>
      )}
    </section>
  );
}
