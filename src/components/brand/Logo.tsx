import { Link } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2" aria-label="TRADEOFF home">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-[var(--shadow-glow)]">
        <ArrowLeftRight className="h-4 w-4" strokeWidth={2.5} />
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
        TRADE<span className="text-primary">OFF</span>
      </span>
    </Link>
  );
}
