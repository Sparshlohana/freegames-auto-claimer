import {
  CheckCircle2,
  Gamepad2,
  Gift,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/common/StatCard";
import { GameCard, GameCardSkeleton } from "@/components/common/GameCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { formatAgo } from "@/lib/format";
import { useApp } from "@/state/AppContext";
import type { PageKey } from "@/components/layout/nav";

export function Dashboard({ onNavigate }: { onNavigate: (k: PageKey) => void }) {
  const {
    ready,
    games,
    history,
    account,
    lastScan,
    scanning,
    scan,
    claimAll,
    validate,
    validating,
    claimingIds,
    claim,
  } = useApp();

  const available = games.filter((g) => g.status === "available");
  const claimedCount = history.filter(
    (h) => h.result === "claimed" || h.result === "owned",
  ).length;
  const loading = !ready;
  const anyClaiming = claimingIds.length > 0;

  const statusLabel: Record<typeof account.status, string> = {
    connected: "Connected",
    connecting: "Connecting…",
    expired: "Session expired",
    disconnected: "Not connected",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your Epic Games free loot at a glance."
        actions={
          <>
            <Button variant="secondary" loading={scanning} onClick={scan}>
              <RefreshCw className="h-4 w-4" /> Scan Now
            </Button>
            <Button
              loading={anyClaiming}
              disabled={available.length === 0}
              onClick={claimAll}
            >
              <Gift className="h-4 w-4" /> Claim All
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Available games"
          value={available.length}
          icon={Sparkles}
          tone="success"
          loading={loading}
        />
        <StatCard
          label="Games claimed"
          value={claimedCount}
          icon={CheckCircle2}
          tone="brand"
          loading={loading}
        />
        <StatCard
          label="Last scan"
          value={formatAgo(lastScan)}
          icon={RefreshCw}
          tone="info"
          loading={loading}
        />
        <StatCard
          label="Epic account"
          value={statusLabel[account.status]}
          icon={ShieldCheck}
          tone={account.status === "connected" ? "success" : "warning"}
          loading={loading}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="secondary" loading={scanning} onClick={scan}>
            <RefreshCw className="h-4 w-4" /> Scan Now
          </Button>
          <Button variant="secondary" disabled={available.length === 0} loading={anyClaiming} onClick={claimAll}>
            <Gift className="h-4 w-4" /> Claim All ({available.length})
          </Button>
          {account.status === "connected" ? (
            <Button variant="secondary" loading={validating} onClick={validate}>
              <ShieldCheck className="h-4 w-4" /> Validate Session
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => onNavigate("epic")}>
              <PlugZap className="h-4 w-4" /> Connect Epic
            </Button>
          )}
        </CardContent>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-fg">Available now</h2>
          {games.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => onNavigate("free-games")}>
              View all
            </Button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        ) : available.length === 0 ? (
          <EmptyState
            icon={Gamepad2}
            title="No free games right now"
            description="Run a scan to fetch the latest Epic Games giveaways."
            action={
              <Button loading={scanning} onClick={scan}>
                <RefreshCw className="h-4 w-4" /> Scan Now
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {available.slice(0, 6).map((game) => (
              <GameCard
                key={game.id}
                game={game}
                claiming={claimingIds.includes(game.id)}
                onClaim={claim}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
