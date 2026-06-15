import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { GameStatus } from "@/types/game";

const map: Record<GameStatus, { label: string; tone: BadgeTone }> = {
  available: { label: "Available", tone: "success" },
  claimed: { label: "Claimed", tone: "brand" },
  owned: { label: "Already Owned", tone: "info" },
  expired: { label: "Expired", tone: "danger" },
};

export function StatusBadge({ status }: { status: GameStatus }) {
  const { label, tone } = map[status];
  return <Badge tone={tone}>{label}</Badge>;
}
