import { useEffect, useRef, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { Dashboard } from "@/pages/Dashboard";
import { FreeGames } from "@/pages/FreeGames";
import { EpicAccount } from "@/pages/EpicAccount";
import { ClaimHistory } from "@/pages/ClaimHistory";
import { Settings } from "@/pages/Settings";
import { useApp } from "@/state/AppContext";
import { isTauri } from "@/services/storage/env";
import type { PageKey } from "@/components/layout/nav";

export default function App() {
  const [page, setPage] = useState<PageKey>("dashboard");
  const { ready, games, scan } = useApp();
  const didInitialScan = useRef(false);

  // Auto-scan once on first launch when no games are cached yet.
  useEffect(() => {
    if (ready && !didInitialScan.current && games.length === 0 && isTauri()) {
      didInitialScan.current = true;
      void scan();
    }
  }, [ready, games.length, scan]);

  return (
    <div className="flex h-screen overflow-hidden bg-base text-fg">
      <Sidebar active={page} onNavigate={setPage} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar active={page} />
        <main className="flex-1 overflow-y-auto">
          <div className="animate-fade-in mx-auto max-w-7xl p-6">
            {page === "dashboard" && <Dashboard onNavigate={setPage} />}
            {page === "free-games" && <FreeGames />}
            {page === "epic" && <EpicAccount />}
            {page === "history" && <ClaimHistory />}
            {page === "settings" && <Settings />}
          </div>
        </main>
      </div>
    </div>
  );
}
