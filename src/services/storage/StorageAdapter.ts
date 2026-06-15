/**
 * Storage abstraction. The rest of the app depends only on this interface,
 * so the underlying engine (Tauri Store today, anything later) can be swapped
 * without touching feature code.
 */
export interface StorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}
