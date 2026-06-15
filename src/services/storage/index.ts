import type { StorageAdapter } from "./StorageAdapter";
import { TauriStoreAdapter } from "./TauriStoreAdapter";
import { LocalStorageAdapter } from "./LocalStorageAdapter";
import { isTauri } from "./env";

export type { StorageAdapter } from "./StorageAdapter";

/** Canonical persisted keys, kept in one place to avoid typos. */
export const STORAGE_KEYS = {
  settings: "settings",
  games: "games",
  claimHistory: "claimHistory",
  epicAccount: "epicAccount",
  lastScan: "lastScan",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Single app-wide storage instance. Swapping the engine later means changing
 * only this factory — every consumer talks to the {@link StorageAdapter}.
 */
export const storage: StorageAdapter = isTauri()
  ? new TauriStoreAdapter()
  : new LocalStorageAdapter();
