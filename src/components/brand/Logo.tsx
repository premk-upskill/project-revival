import { Link } from "@tanstack/react-router";

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="group flex items-center gap-2.5" aria-label="TRADEOFF home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform duration-300 group-hover:-rotate-6">
        <svg aria-hidden="true" viewBox="0 0 40 40" className="h-7 w-7" fill="none">
          <path
            d="M8.5 13.2c0-2.2 2.4-3.5 4.2-2.3l4 2.7a6 6 0 0 1 6.6 0l4-2.7c1.8-1.2 4.2.1 4.2 2.3v.4a6 6 0 0 1-2.7 5L24 21.4a6 6 0 0 1-1.1 6.4l-3 3.6a2.5 2.5 0 0 1-3.8 0l-3-3.6a6 6 0 0 1-1.1-6.4l-4.8-2.8a6 6 0 0 1-2.7-5v-.4Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="m11.7 18.4 7.2 4.1 9.2-5.3M18.9 22.5v7"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="22.5" r="1.6" fill="currentColor" />
        </svg>
      </span>
      <span className="font-display text-[17px] font-bold tracking-[-.045em] text-foreground">
        TRADEOFF
      </span>
      <span className="rounded-full border border-border px-2 py-0.5 text-[8px] font-semibold tracking-[0.13em] text-muted-foreground">
        BETA
      </span>
    </Link>
  );
}
