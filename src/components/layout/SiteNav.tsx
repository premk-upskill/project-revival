import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth";

export function SiteNav() {
  const { user, loading } = useAuth();
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-7 font-mono text-xs tracking-wide text-muted-foreground md:flex">
          <a href="/#how" className="transition-colors hover:text-foreground">How it works</a>
          <a href="/#modes" className="transition-colors hover:text-foreground">Trade or credits</a>
          <a href="/#skills" className="transition-colors hover:text-foreground">Skills</a>
        </nav>
        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="font-mono text-xs tracking-wide text-muted-foreground hover:text-foreground">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="font-mono text-xs tracking-wide">
                <Link to="/register">Start exchanging</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
