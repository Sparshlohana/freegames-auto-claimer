import type { Game } from "@/types/game";
import type { ClaimResult } from "@/types/epic";

/**
 * Platform service contract. FreeLoot ships with an Epic implementation, but
 * any future store (GOG, etc.) only needs to satisfy this interface — the UI
 * and stores depend on the abstraction, not the concrete platform.
 */
export interface PlatformService {
  readonly id: string;
  readonly name: string;

  scanFreeGames(): Promise<Game[]>;
  claimGame(namespace: string, offerId: string): Promise<ClaimResult>;
  claimAllGames(offers: Array<[string, string]>): Promise<ClaimResult[]>;
  validateSession(): Promise<boolean>;
  connectAccount(): Promise<void>;
  disconnectAccount(): Promise<void>;
}
