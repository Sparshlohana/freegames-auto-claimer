import { load, type Store } from "@tauri-apps/plugin-store";
import type { StorageAdapter } from "./StorageAdapter";

/** Persists data to a JSON file in the app data dir via the Tauri Store plugin. */
export class TauriStoreAdapter implements StorageAdapter {
  private storePromise: Promise<Store>;

  constructor(filename = "freeloot.store.json") {
    this.storePromise = load(filename, { autoSave: true, defaults: {} });
  }

  async get<T>(key: string): Promise<T | null> {
    const store = await this.storePromise;
    const value = await store.get<T>(key);
    return value ?? null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    const store = await this.storePromise;
    await store.set(key, value);
    await store.save();
  }

  async delete(key: string): Promise<void> {
    const store = await this.storePromise;
    await store.delete(key);
    await store.save();
  }

  async clear(): Promise<void> {
    const store = await this.storePromise;
    await store.clear();
    await store.save();
  }
}
