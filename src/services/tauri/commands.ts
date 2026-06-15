import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "@/services/storage/env";
import type { Game } from "@/types/game";
import type { ClaimResult } from "@/types/epic";

/** Thrown when a backend command is called outside the desktop runtime. */
export class NotInDesktopError extends Error {
  constructor() {
    super("This action requires the FreeLoot desktop app.");
    this.name = "NotInDesktopError";
  }
}

function ensureDesktop(): void {
  if (!isTauri()) throw new NotInDesktopError();
}

/** Strongly-typed wrappers around the Rust `#[tauri::command]` handlers. */
export const commands = {
  scanGames(): Promise<Game[]> {
    ensureDesktop();
    return invoke<Game[]>("scan_games");
  },

  connectEpic(): Promise<void> {
    ensureDesktop();
    return invoke<void>("connect_epic");
  },

  validateSession(): Promise<boolean> {
    ensureDesktop();
    return invoke<boolean>("validate_session");
  },

  disconnectEpic(): Promise<void> {
    ensureDesktop();
    return invoke<void>("disconnect_epic");
  },

  claimGame(namespace: string, offerId: string): Promise<ClaimResult> {
    ensureDesktop();
    return invoke<ClaimResult>("claim_game", { namespace, offerId });
  },

  claimAllGames(offers: Array<[string, string]>): Promise<ClaimResult[]> {
    ensureDesktop();
    return invoke<ClaimResult[]>("claim_all_games", { offers });
  },
};
