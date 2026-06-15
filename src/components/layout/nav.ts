import {
  History,
  LayoutDashboard,
  Settings as SettingsIcon,
  Gamepad2,
  UserCircle,
  type LucideIcon,
} from "lucide-react";

export type PageKey = "dashboard" | "free-games" | "epic" | "history" | "settings";

export interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "free-games", label: "Free Games", icon: Gamepad2 },
  { key: "epic", label: "Epic Account", icon: UserCircle },
  { key: "history", label: "Claim History", icon: History },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

export const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: "Dashboard",
  "free-games": "Free Games",
  epic: "Epic Account",
  history: "Claim History",
  settings: "Settings",
};
