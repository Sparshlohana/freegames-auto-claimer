import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { isTauri } from "@/services/storage/env";

/** Backend events emitted by the Rust Epic module. */
export interface EpicEventHandlers {
  onConnected?: (connected: boolean) => void;
  onValidated?: (valid: boolean) => void;
  onDisconnected?: () => void;
}

/**
 * Subscribe to Epic session lifecycle events. Returns an unsubscribe function.
 */
export async function subscribeEpicEvents(
  handlers: EpicEventHandlers,
): Promise<UnlistenFn> {
  if (!isTauri()) return () => {};

  const unlisteners: UnlistenFn[] = [];

  if (handlers.onConnected) {
    unlisteners.push(
      await listen<boolean>("epic:connected", (e) =>
        handlers.onConnected?.(e.payload),
      ),
    );
  }
  if (handlers.onValidated) {
    unlisteners.push(
      await listen<boolean>("epic:validated", (e) =>
        handlers.onValidated?.(e.payload),
      ),
    );
  }
  if (handlers.onDisconnected) {
    unlisteners.push(
      await listen<boolean>("epic:disconnected", () =>
        handlers.onDisconnected?.(),
      ),
    );
  }

  return () => unlisteners.forEach((fn) => fn());
}
