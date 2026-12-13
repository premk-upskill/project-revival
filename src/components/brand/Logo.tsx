import { Link } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="TRADEOFF home">
      <span className="grid h-8 w-8 place-items-center rounded-md border border-primary/25 bg-primary/10 text-primary">
        <ArrowLeftRight className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
        TRADE<span className="text-primary">OFF</span>
      </span>
      <span className="border border-primary/25 px-1.5 py-0.5 font-mono text-[8px] tracking-[0.12em] text-primary">BETA</span>
    </Link>
  );
}
