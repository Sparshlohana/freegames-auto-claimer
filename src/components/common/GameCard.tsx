import { CalendarClock, Check, ExternalLink, Gift } from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatRelative } from "@/lib/format";
import { isTauri } from "@/services/storage/env";
import type { Game } from "@/types/game";

export interface GameCardProps {
  game: Game;
  claiming?: boolean;
  onClaim: (game: Game) => void;
}

export function GameCard({ game, claiming, onClaim }: GameCardProps) {
  const claimable = game.status === "available";

  const openStore = () => {
    if (isTauri()) void openUrl(game.storeUrl);
    else window.open(game.storeUrl, "_blank");
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-200 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-2">
        {game.coverImage ? (
          <img
            src={game.coverImage}
            alt={game.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Gift className="h-10 w-10 text-faint" />
          </div>
        )}
        <div className="absolute right-3 top-3">
          <StatusBadge status={game.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-semibold text-fg" title={game.title}>
          {game.title}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-muted">
          {game.description || "Free game on the Epic Games Store."}
        </p>

        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="font-medium text-fg">
            <span className="text-faint line-through">{game.originalPrice}</span>{" "}
            <span className="text-success">Free</span>
          </span>
          {game.expiresAt && (
            <span className="flex items-center gap-1 text-xs text-muted">
              <CalendarClock className="h-3.5 w-3.5" />
              {formatRelative(game.expiresAt)}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button
            size="sm"
            variant={claimable ? "primary" : "secondary"}
            className="flex-1"
            disabled={!claimable}
            loading={claiming}
            onClick={() => onClaim(game)}
          >
            {game.status === "available" && <Gift className="h-4 w-4" />}
            {game.status === "available" && "Claim"}
            {game.status === "claimed" && (
              <>
                <Check className="h-4 w-4" /> Claimed
              </>
            )}
            {game.status === "owned" && "Owned"}
            {game.status === "expired" && "Expired"}
          </Button>
          <Button size="sm" variant="outline" onClick={openStore} title="Open Epic Store page">
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function GameCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="skeleton-shimmer relative aspect-[16/9] bg-surface-2" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-surface-2" />
        <div className="h-3 w-full rounded bg-surface-2" />
        <div className="h-3 w-2/3 rounded bg-surface-2" />
        <div className="h-8 w-full rounded-xl bg-surface-2" />
      </div>
    </div>
  );
}
