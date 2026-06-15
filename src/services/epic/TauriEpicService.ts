import { commands } from "@/services/tauri/commands";
import type { Game } from "@/types/game";
import type { ClaimResult } from "@/types/epic";
import type { PlatformService } from "./EpicService";

/**
 * Epic implementation backed by the Rust commands, which in turn use Epic's
 * public promotions API for scanning and a native webview for login / claiming.
 */
export class TauriEpicService implements PlatformService {
  readonly id = "epic";
  readonly name = "Epic Games";

  scanFreeGames(): Promise<Game[]> {
    return commands.scanGames();
  }

  claimGame(namespace: string, offerId: string): Promise<ClaimResult> {
    return commands.claimGame(namespace, offerId);
  }

  claimAllGames(offers: Array<[string, string]>): Promise<ClaimResult[]> {
    return commands.claimAllGames(offers);
  }

  validateSession(): Promise<boolean> {
    return commands.validateSession();
  }

  connectAccount(): Promise<void> {
    return commands.connectEpic();
  }

  disconnectAccount(): Promise<void> {
    return commands.disconnectEpic();
  }
}
