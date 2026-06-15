import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { epicService } from "@/services/epic";
import { subscribeEpicEvents } from "@/services/epic/events";
import { notify } from "@/services/notifications/notify";
import { storage, STORAGE_KEYS } from "@/services/storage";
import { useToast } from "@/state/toast";
import {
  DEFAULT_SETTINGS,
  type ClaimRecord,
  type EpicAccount,
  type Game,
  type Settings,
} from "@/types";

interface AppState {
  ready: boolean;
  games: Game[];
  history: ClaimRecord[];
  account: EpicAccount;
  settings: Settings;
  lastScan: string | null;
  scanning: boolean;
  validating: boolean;
  claimingIds: string[];
}

interface AppActions {
  scan: () => Promise<void>;
  claim: (game: Game) => Promise<void>;
  claimAll: () => Promise<void>;
  connect: () => Promise<void>;
  validate: () => Promise<void>;
  disconnect: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => void;
  clearHistory: () => void;
}

type AppContextValue = AppState & AppActions;

const DEFAULT_ACCOUNT: EpicAccount = {
  status: "disconnected",
  displayName: null,
  sessionValid: false,
  lastValidated: null,
};

const AppContext = createContext<AppContextValue | null>(null);

/** Apply derived statuses (claimed / expired) onto freshly-scanned games. */
function reconcile(games: Game[], history: ClaimRecord[]): Game[] {
  const claimed = new Set(
    history.filter((h) => h.result === "claimed" || h.result === "owned").map((h) => h.gameId),
  );
  const now = Date.now();
  return games.map((g) => {
    if (claimed.has(g.id)) return { ...g, status: "claimed" as const };
    if (g.expiresAt && new Date(g.expiresAt).getTime() < now) {
      return { ...g, status: "expired" as const };
    }
    return { ...g, status: "available" as const };
  });
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { push } = useToast();

  const [ready, setReady] = useState(false);
  const [games, setGames] = useState<Game[]>([]);
  const [history, setHistory] = useState<ClaimRecord[]>([]);
  const [account, setAccount] = useState<EpicAccount>(DEFAULT_ACCOUNT);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [validating, setValidating] = useState(false);
  const [claimingIds, setClaimingIds] = useState<string[]>([]);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // ---- Hydrate persisted state on startup ----------------------------------
  useEffect(() => {
    let active = true;
    (async () => {
      const [s, g, h, a, ls] = await Promise.all([
        storage.get<Settings>(STORAGE_KEYS.settings),
        storage.get<Game[]>(STORAGE_KEYS.games),
        storage.get<ClaimRecord[]>(STORAGE_KEYS.claimHistory),
        storage.get<EpicAccount>(STORAGE_KEYS.epicAccount),
        storage.get<string>(STORAGE_KEYS.lastScan),
      ]);
      if (!active) return;
      if (s) setSettings({ ...DEFAULT_SETTINGS, ...s });
      if (g) setGames(g);
      if (h) setHistory(h);
      if (a) setAccount(a);
      if (ls) setLastScan(ls);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // ---- Backend session events ----------------------------------------------
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    subscribeEpicEvents({
      onConnected: () => {
        setAccount((prev) => ({
          ...prev,
          status: "connected",
          sessionValid: true,
          lastValidated: new Date().toISOString(),
        }));
        push({ variant: "success", title: "Epic account connected" });
      },
      onValidated: (valid) => {
        setAccount((prev) => ({
          ...prev,
          status: valid ? "connected" : "expired",
          sessionValid: valid,
          lastValidated: new Date().toISOString(),
        }));
      },
      onDisconnected: () => setAccount(DEFAULT_ACCOUNT),
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, [push]);

  // ---- Persistence on change -----------------------------------------------
  useEffect(() => {
    if (ready) void storage.set(STORAGE_KEYS.settings, settings);
  }, [ready, settings]);
  useEffect(() => {
    if (ready) void storage.set(STORAGE_KEYS.games, games);
  }, [ready, games]);
  useEffect(() => {
    if (ready) void storage.set(STORAGE_KEYS.claimHistory, history);
  }, [ready, history]);
  useEffect(() => {
    if (ready) void storage.set(STORAGE_KEYS.epicAccount, account);
  }, [ready, account]);
  useEffect(() => {
    if (ready && lastScan) void storage.set(STORAGE_KEYS.lastScan, lastScan);
  }, [ready, lastScan]);

  // ---- Actions -------------------------------------------------------------
  const scan = useCallback(async () => {
    setScanning(true);
    try {
      const fresh = await epicService.scanFreeGames();
      setGames((prev) => {
        const knownIds = new Set(prev.map((g) => g.id));
        const reconciled = reconcile(fresh, history);
        const newCount = reconciled.filter((g) => !knownIds.has(g.id)).length;
        if (newCount > 0 && settingsRef.current.notifications.onNewGames) {
          void notify("FreeLoot", `${newCount} new Epic game${newCount === 1 ? "" : "s"} found`);
        }
        return reconciled;
      });
      const now = new Date().toISOString();
      setLastScan(now);
      push({ variant: "success", title: "Scan complete", description: `${fresh.length} free game${fresh.length === 1 ? "" : "s"} available` });
    } catch (err) {
      push({ variant: "error", title: "Scan failed", description: errorMessage(err) });
    } finally {
      setScanning(false);
    }
  }, [history, push]);

  const recordClaim = useCallback((game: Game, result: ClaimRecord["result"], message: string) => {
    const record: ClaimRecord = {
      id: crypto.randomUUID(),
      gameId: game.id,
      gameTitle: game.title,
      coverImage: game.coverImage,
      date: new Date().toISOString(),
      result,
      message,
    };
    setHistory((prev) => [record, ...prev]);
  }, []);

  const claim = useCallback(
    async (game: Game) => {
      setClaimingIds((prev) => [...prev, game.id]);
      try {
        const result = await epicService.claimGame(game.namespace, game.offerId);
        const outcome = result.status === "manual" ? "manual" : result.status;
        recordClaim(game, outcome, result.message);
        if (result.status === "claimed" || result.status === "owned") {
          setGames((prev) =>
            prev.map((g) => (g.id === game.id ? { ...g, status: result.status === "owned" ? "owned" : "claimed" } : g)),
          );
          if (settingsRef.current.notifications.onClaims) {
            void notify("FreeLoot", `Game claimed successfully: ${game.title}`);
          }
          push({ variant: "success", title: "Game claimed", description: game.title });
        } else if (result.status === "manual") {
          push({ variant: "info", title: "Action needed", description: result.message });
        } else {
          push({ variant: "error", title: "Claim failed", description: result.message });
        }
      } catch (err) {
        recordClaim(game, "failed", errorMessage(err));
        push({ variant: "error", title: "Claim failed", description: errorMessage(err) });
      } finally {
        setClaimingIds((prev) => prev.filter((id) => id !== game.id));
      }
    },
    [push, recordClaim],
  );

  const claimAll = useCallback(async () => {
    const available = games.filter((g) => g.status === "available");
    for (const game of available) {
      await claim(game);
    }
  }, [games, claim]);

  const connect = useCallback(async () => {
    setAccount((prev) => ({ ...prev, status: "connecting" }));
    try {
      await epicService.connectAccount();
      push({ variant: "info", title: "Sign in to Epic", description: "Complete login in the opened window." });
    } catch (err) {
      setAccount(DEFAULT_ACCOUNT);
      push({ variant: "error", title: "Could not open login", description: errorMessage(err) });
    }
  }, [push]);

  const validate = useCallback(async () => {
    setValidating(true);
    try {
      const valid = await epicService.validateSession();
      setAccount((prev) => ({
        ...prev,
        status: valid ? "connected" : "expired",
        sessionValid: valid,
        lastValidated: new Date().toISOString(),
      }));
      if (!valid && settingsRef.current.notifications.enabled) {
        void notify("FreeLoot", "Epic session expired");
      }
      push({
        variant: valid ? "success" : "error",
        title: valid ? "Session is valid" : "Session expired",
        description: valid ? undefined : "Reconnect your Epic account.",
      });
    } catch (err) {
      push({ variant: "error", title: "Validation failed", description: errorMessage(err) });
    } finally {
      setValidating(false);
    }
  }, [push]);

  const disconnect = useCallback(async () => {
    try {
      await epicService.disconnectAccount();
      setAccount(DEFAULT_ACCOUNT);
      push({ variant: "info", title: "Epic account disconnected" });
    } catch (err) {
      push({ variant: "error", title: "Disconnect failed", description: errorMessage(err) });
    }
  }, [push]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      games,
      history,
      account,
      settings,
      lastScan,
      scanning,
      validating,
      claimingIds,
      scan,
      claim,
      claimAll,
      connect,
      validate,
      disconnect,
      updateSettings,
      clearHistory,
    }),
    [
      ready, games, history, account, settings, lastScan, scanning, validating,
      claimingIds, scan, claim, claimAll, connect, validate, disconnect,
      updateSettings, clearHistory,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Unexpected error";
}
