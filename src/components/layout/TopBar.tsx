import { RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatAgo } from "@/lib/format";
import { PAGE_TITLES, type PageKey } from "./nav";
import { useApp } from "@/state/AppContext";

export function TopBar({ active }: { active: PageKey }) {
  const { lastScan, scanning, scan, validate, validating, account } = useApp();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface/40 px-6 backdrop-blur">
      <div>
        <h2 className="text-sm font-semibold text-fg">{PAGE_TITLES[active]}</h2>
        <p className="text-xs text-faint">Last scan {formatAgo(lastScan)}</p>
      </div>

      <div className="flex items-center gap-2">
        {account.status === "connected" && (
          <Button size="sm" variant="ghost" loading={validating} onClick={validate}>
            <ShieldCheck className="h-4 w-4" />
            Validate
          </Button>
        )}
        <Button size="sm" variant="secondary" loading={scanning} onClick={scan}>
          <RefreshCw className="h-4 w-4" />
          Scan Now
        </Button>
      </div>
    </header>
  );
}
