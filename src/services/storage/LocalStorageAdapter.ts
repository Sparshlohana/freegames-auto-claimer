import type { StorageAdapter } from "./StorageAdapter";

/** Browser fallback used during `vite dev` outside the Tauri runtime. */
export class LocalStorageAdapter implements StorageAdapter {
  private prefix: string;

  constructor(prefix = "freeloot:") {
    this.prefix = prefix;
  }

  private key(key: string): string {
    return `${this.prefix}${key}`;
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = localStorage.getItem(this.key(key));
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    localStorage.setItem(this.key(key), JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    localStorage.removeItem(this.key(key));
  }

  async clear(): Promise<void> {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(this.prefix)) localStorage.removeItem(k);
    }
  }
}
