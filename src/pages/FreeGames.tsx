import { useMemo, useState } from "react";
import { Gamepad2, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { GameCard, GameCardSkeleton } from "@/components/common/GameCard";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { useApp } from "@/state/AppContext";
import type { GameStatus } from "@/types/game";

type StatusFilter = "all" | GameStatus;
type SortKey = "expiry" | "title" | "price";

export function FreeGames() {
  const { ready, games, scanning, scan, claim, claimingIds } = useApp();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("expiry");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      const matchesQuery = !q || g.title.toLowerCase().includes(q);
      const matchesStatus = status === "all" || g.status === status;
      return matchesQuery && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "price")
        return parsePrice(b.originalPrice) - parsePrice(a.originalPrice);
      // expiry: soonest first, unknown dates last
      const at = a.expiresAt ? new Date(a.expiresAt).getTime() : Infinity;
      const bt = b.expiresAt ? new Date(b.expiresAt).getTime() : Infinity;
      return at - bt;
    });
  }, [games, query, status, sort]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Free Games"
        description="Browse every Epic Games giveaway FreeLoot has discovered."
        actions={
          <Button variant="secondary" loading={scanning} onClick={scan}>
            <RefreshCw className="h-4 w-4" /> Scan Now
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input
            className="pl-9"
            placeholder="Search games…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          className="w-44"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
        >
          <option value="all">All statuses</option>
          <option value="available">Available</option>
          <option value="claimed">Claimed</option>
          <option value="owned">Already Owned</option>
          <option value="expired">Expired</option>
        </Select>
        <Select
          className="w-44"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
        >
          <option value="expiry">Sort: Expiring soon</option>
          <option value="title">Sort: Title (A–Z)</option>
          <option value="price">Sort: Highest value</option>
        </Select>
      </div>

      {!ready ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <GameCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Gamepad2}
          title={games.length === 0 ? "No games yet" : "No matches"}
          description={
            games.length === 0
              ? "Run a scan to pull the latest Epic giveaways."
              : "Try a different search or filter."
          }
          action={
            games.length === 0 ? (
              <Button loading={scanning} onClick={scan}>
                <RefreshCw className="h-4 w-4" /> Scan Now
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((game) => (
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
  );
}

function parsePrice(price: string): number {
  const n = Number.parseFloat(price.replace(/[^0-9.]/g, ""));
  return Number.isNaN(n) ? 0 : n;
}
