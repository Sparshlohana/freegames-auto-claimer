/** Connection state of the Epic account session. */
export type EpicStatus = "disconnected" | "connecting" | "connected" | "expired";

export interface EpicAccount {
  status: EpicStatus;
  /** Optional display label for the connected account. */
  displayName: string | null;
  /** Whether the last validation found a live session. */
  sessionValid: boolean;
  /** ISO timestamp of the last successful validation. */
  lastValidated: string | null;
}

/** Result of a single claim attempt. Mirrors the Rust `ClaimResult`. */
export interface ClaimResult {
  offerId: string;
  status: "claimed" | "owned" | "manual" | "failed";
  message: string;
}
