import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Coins, ArrowDownLeft, ArrowUpRight, Gift, History } from "lucide-react";
import { useProfile } from "@/lib/auth";
import { fetchMyTransactions, type CreditTransaction } from "@/lib/wallet";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({
    meta: [
      { title: "TO Wallet & Ledger — TRADEOFF" },
      { name: "description", content: "View your TO Credits balance and transaction history." },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { data: profile } = useProfile();
  const { data: transactions, isLoading } = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: fetchMyTransactions,
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          TO Credits Wallet
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your credit balance and complete transaction history ledger.
        </p>
      </div>

      {/* Credit Summary Card */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="overflow-hidden border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card shadow-[var(--shadow-soft)] sm:col-span-2">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold text-primary">
              Current Balance
            </CardDescription>
            <CardTitle className="flex items-center gap-3 font-display text-4xl font-bold text-foreground">
              <Coins className="h-8 w-8 text-primary" />
              {profile?.to_credits ?? 5}{" "}
              <span className="text-xl font-medium text-muted-foreground">TO Credits</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end justify-between gap-4 text-xs text-muted-foreground">
            <p className="max-w-lg">
              Earn credits by teaching skills to others. Spend credits to learn skills without a
              reciprocal swap. One session costs or earns one credit.
            </p>
            <p className="font-mono text-[11px]">Member · {profile?.id?.slice(0, 8) || "—"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase font-semibold">
              Welcome Gift
            </CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold">
              <Gift className="h-5 w-5 text-emerald-600" />5 TO
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Granted upon account creation to jumpstart your skill exchange journey.
          </CardContent>
        </Card>
      </div>

      {/* Transaction Ledger Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <History className="h-5 w-5 text-muted-foreground" />
            Transaction History
          </CardTitle>
          <CardDescription>
            Every credit earned or spent is recorded permanently on the ledger.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading ledger...</p>
          ) : !transactions || transactions.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-foreground">No transactions yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Initial welcome bonus was credited upon registration.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {transactions.map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-md px-2 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full ${
                          isPositive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {isPositive ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">{tx.description}</p>
                          <Badge variant="outline" className="text-[10px] font-medium">
                            {tx.transaction_type === "welcome_bonus"
                              ? "Welcome bonus"
                              : isPositive
                                ? "Earned"
                                : "Spent"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.created_at).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-sm font-bold ${isPositive ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}
                    >
                      {isPositive ? `+${tx.amount}` : tx.amount} TO
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
