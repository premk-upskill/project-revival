import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { useAuth } from "@/lib/auth";

export function SiteNav() {
  const { user, loading } = useAuth();
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <Logo />
        <nav className="hidden items-center gap-8 text-[13px] font-medium text-muted-foreground md:flex">
          <a href="/#how" className="transition-colors hover:text-foreground">How it works</a>
          <a href="/#modes" className="transition-colors hover:text-foreground">How to exchange</a>
          <a href="/#skills" className="transition-colors hover:text-foreground">Explore skills</a>
        </nav>
        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <Button asChild>
              <Link to="/dashboard">Go to dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="text-sm font-medium text-muted-foreground hover:text-foreground">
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
