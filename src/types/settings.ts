export interface NotificationSettings {
  enabled: boolean;
  onNewGames: boolean;
  onClaims: boolean;
}

export interface ScanningSettings {
  autoScan: boolean;
  /** Interval between automatic scans, in minutes. */
  intervalMinutes: number;
}

export interface ClaimingSettings {
  autoClaim: boolean;
  confirmBeforeClaim: boolean;
}

export interface StorageSettings {
  /** Where the Epic session is persisted (informational; managed by Tauri). */
  sessionPath: string;
  /** Where application data is persisted. */
  dataPath: string;
}

export interface Settings {
  notifications: NotificationSettings;
  scanning: ScanningSettings;
  claiming: ClaimingSettings;
  storage: StorageSettings;
}

export const DEFAULT_SETTINGS: Settings = {
  notifications: {
    enabled: true,
    onNewGames: true,
    onClaims: true,
  },
  scanning: {
    autoScan: false,
    intervalMinutes: 360,
  },
  claiming: {
    autoClaim: false,
    confirmBeforeClaim: true,
  },
  storage: {
    sessionPath: "App web context (managed by Tauri)",
    dataPath: "freeloot.store.json (app data dir)",
  },
};
