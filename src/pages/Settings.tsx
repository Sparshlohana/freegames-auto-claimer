import type { ReactNode } from "react";
import { Bell, FolderCog, Gift, ScanLine } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/common/PageHeader";
import { useApp } from "@/state/AppContext";

const SCAN_INTERVALS: Array<{ value: number; label: string }> = [
  { value: 60, label: "Every hour" },
  { value: 180, label: "Every 3 hours" },
  { value: 360, label: "Every 6 hours" },
  { value: 720, label: "Every 12 hours" },
  { value: 1440, label: "Every day" },
];

export function Settings() {
  const { settings, updateSettings } = useApp();
  const { notifications, scanning, claiming, storage } = settings;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Tune how FreeLoot scans, claims, and notifies." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" /> Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border-soft">
          <Row label="Enable desktop notifications" description="Master switch for all alerts.">
            <Switch
              checked={notifications.enabled}
              onChange={(v) => updateSettings({ notifications: { ...notifications, enabled: v } })}
            />
          </Row>
          <Row label="Notify on new games" description="Alert when a scan finds new giveaways.">
            <Switch
              checked={notifications.onNewGames}
              disabled={!notifications.enabled}
              onChange={(v) => updateSettings({ notifications: { ...notifications, onNewGames: v } })}
            />
          </Row>
          <Row label="Notify on successful claims" description="Alert when a game is claimed.">
            <Switch
              checked={notifications.onClaims}
              disabled={!notifications.enabled}
              onChange={(v) => updateSettings({ notifications: { ...notifications, onClaims: v } })}
            />
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-brand" /> Scanning
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border-soft">
          <Row label="Auto scan" description="Periodically scan for new free games.">
            <Switch
              checked={scanning.autoScan}
              onChange={(v) => updateSettings({ scanning: { ...scanning, autoScan: v } })}
            />
          </Row>
          <Row label="Scan interval" description="How often automatic scans run.">
            <Select
              className="w-44"
              value={scanning.intervalMinutes}
              disabled={!scanning.autoScan}
              onChange={(e) =>
                updateSettings({ scanning: { ...scanning, intervalMinutes: Number(e.target.value) } })
              }
            >
              {SCAN_INTERVALS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-brand" /> Claiming
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border-soft">
          <Row label="Auto claim" description="Claim newly found free games automatically.">
            <Switch
              checked={claiming.autoClaim}
              onChange={(v) => updateSettings({ claiming: { ...claiming, autoClaim: v } })}
            />
          </Row>
          <Row label="Confirm before claim" description="Ask before each claim.">
            <Switch
              checked={claiming.confirmBeforeClaim}
              onChange={(v) => updateSettings({ claiming: { ...claiming, confirmBeforeClaim: v } })}
            />
          </Row>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderCog className="h-4 w-4 text-brand" /> Storage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-fg">Session location</p>
            <Input value={storage.sessionPath} readOnly />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-fg">Data location</p>
            <Input value={storage.dataPath} readOnly />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div>
        <p className="text-sm font-medium text-fg">{label}</p>
        <p className="text-xs text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
