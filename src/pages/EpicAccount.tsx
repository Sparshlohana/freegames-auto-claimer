import {
  CheckCircle2,
  LogOut,
  PlugZap,
  RefreshCcw,
  ShieldCheck,
  ShieldX,
  UserCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { formatDateTime } from "@/lib/format";
import { useApp } from "@/state/AppContext";

export function EpicAccount() {
  const { account, connect, validate, validating, disconnect } = useApp();
  const connected = account.status === "connected";
  const connecting = account.status === "connecting";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Epic Account"
        description="Connect once — your session is stored locally and reused for claims."
      />

      <Card className="overflow-hidden">
        <div className="app-aurora flex items-center gap-4 border-b border-border p-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2">
            <UserCircle className="h-8 w-8 text-brand" />
          </div>
          <div className="flex-1">
            <p className="text-lg font-semibold text-fg">
              {account.displayName ?? "Epic Games account"}
            </p>
            <div className="mt-1 flex items-center gap-2">
              {connected ? (
                <Badge tone="success">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Connected
                </Badge>
              ) : account.status === "expired" ? (
                <Badge tone="danger">
                  <ShieldX className="h-3.5 w-3.5" /> Session expired
                </Badge>
              ) : (
                <Badge tone="neutral">Not connected</Badge>
              )}
            </div>
          </div>
        </div>

        <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
          <Field label="Connection status" value={connected ? "Connected" : connecting ? "Connecting…" : "Disconnected"} />
          <Field
            label="Session validity"
            value={account.sessionValid ? "Valid" : "Unknown / invalid"}
          />
          <Field label="Last validation" value={formatDateTime(account.lastValidated)} />
          <Field label="Credentials stored" value="None — login handled by Epic" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {!connected ? (
            <Button loading={connecting} onClick={connect}>
              <PlugZap className="h-4 w-4" /> Connect Epic Account
            </Button>
          ) : (
            <>
              <Button variant="secondary" loading={validating} onClick={validate}>
                <ShieldCheck className="h-4 w-4" /> Validate Session
              </Button>
              <Button variant="secondary" onClick={connect}>
                <RefreshCcw className="h-4 w-4" /> Reconnect
              </Button>
              <Button variant="danger" onClick={disconnect}>
                <LogOut className="h-4 w-4" /> Disconnect
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <p className="text-xs leading-relaxed text-faint">
        A secure Epic login window opens in-app. You sign in directly with Epic
        (including any captcha or 2FA); FreeLoot only keeps the resulting session
        locally and never sees your password.
      </p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-faint">{label}</p>
      <p className="mt-1 text-sm font-medium text-fg">{value}</p>
    </div>
  );
}
