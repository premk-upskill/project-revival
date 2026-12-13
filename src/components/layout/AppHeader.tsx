import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Coins, Inbox, LayoutDashboard, LogOut, User as UserIcon, Sparkles, Bell, Wallet, Menu } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/lib/auth";
import { fetchMyNotifications, markNotificationAsRead } from "@/lib/notifications";
import { isDemoMode } from "@/lib/mock-data";

function initials(name: string, email: string) {
  const src = name.trim() || email;
  return src.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

export function AppHeader() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const qc = useQueryClient();
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchMyNotifications,
    enabled: !!user,
    refetchInterval: 30000,
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    if (isDemoMode()) { localStorage.removeItem("tradeoff-demo-mode"); localStorage.removeItem("tradeoff-active-persona"); localStorage.removeItem("tradeoff-demo-data-v1"); }
    else await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const name = profile?.full_name || user?.email || "";

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo to="/dashboard" />
          <span className="hidden border-l border-border pl-4 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground lg:inline">CREDIT EXCHANGE</span>
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/dashboard"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              activeProps={{ className: "bg-secondary text-foreground font-semibold" }}
            >
              Dashboard
            </Link>
            <Link
              to="/matches"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              activeProps={{ className: "bg-secondary text-foreground font-semibold" }}
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Find Matches
            </Link>
            <Link
              to="/requests"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              activeProps={{ className: "bg-secondary text-foreground font-semibold" }}
            >
              Requests
            </Link>
            <Link
              to="/wallet"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              activeProps={{ className: "bg-secondary text-foreground font-semibold" }}
            >
              Wallet
            </Link>
            <Link
              to="/profile"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              activeProps={{ className: "bg-secondary text-foreground font-semibold" }}
            >
              My Skills
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground md:hidden" aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuItem asChild><Link to="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" />Dashboard</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/matches"><Sparkles className="mr-2 h-4 w-4" />Find Matches</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/requests"><Inbox className="mr-2 h-4 w-4" />Requests</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/wallet"><Wallet className="mr-2 h-4 w-4" />Wallet</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/profile"><UserIcon className="mr-2 h-4 w-4" />My Skills</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {isDemoMode() && <span className="rounded-full border border-primary/20 bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary">Demo mode</span>}
          {/* Notification Bell Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="relative rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition outline-none"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-primary" />
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-2">
              <DropdownMenuLabel className="font-semibold text-sm">Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">No new notifications</p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={async () => {
                        await markNotificationAsRead(n.id);
                        qc.invalidateQueries({ queryKey: ["notifications"] });
                        if (n.link) navigate({ to: n.link });
                      }}
                      className={`rounded-lg p-2.5 text-xs transition cursor-pointer ${
                        n.read ? "bg-card text-muted-foreground" : "bg-primary/10 text-foreground font-medium"
                      }`}
                    >
                      <p className="font-semibold">{n.title}</p>
                      <p className="text-[11px] text-muted-foreground">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Credit Badge (Clickable to /wallet) */}
          {isLoading ? (
            <Skeleton className="h-8 w-20 rounded-full" />
          ) : (
            <Link
              to="/wallet"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-sm font-semibold text-accent-foreground hover:opacity-90 transition"
              title={`${profile?.to_credits ?? 0} TO credits available · View wallet`}
            >
              <Coins className="h-4 w-4" />
              {profile?.to_credits ?? 0}
              <span className="hidden font-medium sm:inline">TO</span>
            </Link>
          )}

          {/* User Account Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="rounded-full outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <Avatar className="h-9 w-9 border border-border">
                {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={name} /> : null}
                <AvatarFallback className="bg-secondary text-sm font-semibold">
                  {initials(profile?.full_name ?? "", user?.email ?? "?")}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="space-y-0.5">
                <p className="truncate text-sm font-semibold">{profile?.full_name || "Your account"}</p>
                <p className="truncate text-xs font-normal text-muted-foreground">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/matches">
                  <Sparkles className="mr-2 h-4 w-4 text-primary" />
                  Find Matches
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/requests">
                  <Inbox className="mr-2 h-4 w-4" />
                  Requests
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/wallet">
                  <Wallet className="mr-2 h-4 w-4" />
                  TO Wallet
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/profile">
                  <UserIcon className="mr-2 h-4 w-4" />
                  Profile & Skills
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
