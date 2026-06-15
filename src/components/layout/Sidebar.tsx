import { Swords } from "lucide-react";
import { cn } from "@/lib/cn";
import { NAV_ITEMS, type PageKey } from "./nav";
import { useApp } from "@/state/AppContext";

export interface SidebarProps {
  active: PageKey;
  onNavigate: (key: PageKey) => void;
}

export function Sidebar({ active, onNavigate }: SidebarProps) {
  const { account } = useApp();
  const connected = account.status === "connected";

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-surface/60">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand shadow-lg shadow-brand/30">
          <Swords className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-fg">FreeLoot</p>
          <p className="text-[11px] text-faint">Epic Games claimer</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-soft text-brand"
                  : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="m-3 rounded-xl border border-border bg-surface-2 p-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              connected ? "bg-success" : "bg-faint",
            )}
          />
          <span className="text-xs font-medium text-muted">
            {connected ? "Epic connected" : "Not connected"}
          </span>
        </div>
      </div>
    </aside>
  );
}
