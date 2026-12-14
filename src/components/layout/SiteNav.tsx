import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth";

export function SiteNav() {
  const { user, loading } = useAuth();
  return (
    <header className="pointer-events-none sticky top-3 z-50 mx-auto -mb-16 w-full max-w-7xl px-4 pt-3 sm:px-6">
      <div className="pointer-events-auto flex h-[4.5rem] items-center justify-between rounded-2xl border border-white/70 bg-white/70 px-4 shadow-[0_12px_40px_-20px_rgba(15,38,55,.35)] backdrop-blur-2xl transition-shadow duration-300 hover:shadow-[0_16px_48px_-20px_rgba(15,38,55,.4)] sm:rounded-full sm:px-7">
        <Logo />
        <nav className="hidden items-center gap-8 text-[13px] font-medium text-muted-foreground md:flex">
          <a href="/#how" className="transition-colors hover:text-foreground">
            How it works
          </a>
          <a href="/#modes" className="transition-colors hover:text-foreground">
            How to exchange
          </a>
          <a href="/#skills" className="transition-colors hover:text-foreground">
            Explore skills
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="rounded-full px-5 text-sm font-semibold">
                <Link to="/register">Start exchanging</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
