/** Status of a free game relative to the connected Epic account. */
export type GameStatus = "available" | "claimed" | "owned" | "expired";

/**
 * A free game offer. Mirrors the `Game` struct serialized by the Rust
 * `scan_games` command (serde `camelCase`).
 */
export interface Game {
  id: string;
  namespace: string;
  offerId: string;
  title: string;
  description: string;
  coverImage: string;
  originalPrice: string;
  currency: string;
  /** ISO-8601 giveaway end date, when known. */
  expiresAt: string | null;
  storeUrl: string;
  status: GameStatus;
}
