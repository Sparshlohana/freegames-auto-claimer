/** Outcome recorded in the claim history log. */
export type ClaimOutcome = "claimed" | "owned" | "failed" | "manual";

export interface ClaimRecord {
  id: string;
  gameId: string;
  gameTitle: string;
  coverImage: string;
  /** ISO timestamp of the attempt. */
  date: string;
  result: ClaimOutcome;
  message: string;
}
