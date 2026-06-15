import { useMemo, useState } from "react";
import { History, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { formatDateTime } from "@/lib/format";
import { useApp } from "@/state/AppContext";
import type { ClaimOutcome } from "@/types/claim";

type ResultFilter = "all" | ClaimOutcome;

const resultMeta: Record<ClaimOutcome, { label: string; tone: BadgeTone }> = {
  claimed: { label: "Claimed", tone: "success" },
  owned: { label: "Already Owned", tone: "info" },
  manual: { label: "Needs action", tone: "warning" },
  failed: { label: "Failed", tone: "danger" },
};

export function ClaimHistory() {
  const { history, clearHistory } = useApp();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<ResultFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((h) => {
      const matchesQuery = !q || h.gameTitle.toLowerCase().includes(q);
      const matchesResult = result === "all" || h.result === result;
      return matchesQuery && matchesResult;
    });
  }, [history, query, result]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Claim History"
        description="Every claim attempt FreeLoot has made on your behalf."
        actions={
          history.length > 0 ? (
            <Button variant="danger" size="sm" onClick={clearHistory}>
              <Trash2 className="h-4 w-4" /> Clear
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input
            className="pl-9"
            placeholder="Search by game…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          className="w-44"
          value={result}
          onChange={(e) => setResult(e.target.value as ResultFilter)}
        >
          <option value="all">All results</option>
          <option value="claimed">Claimed</option>
          <option value="owned">Already Owned</option>
          <option value="manual">Needs action</option>
          <option value="failed">Failed</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title={history.length === 0 ? "No claims yet" : "No matches"}
          description={
            history.length === 0
              ? "Claimed games will appear here with their outcome."
              : "Try a different search or filter."
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-xs uppercase tracking-wide text-faint">
                <th className="px-4 py-3 font-medium">Game</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Result</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((record) => {
                const meta = resultMeta[record.result];
                return (
                  <tr
                    key={record.id}
                    className="border-b border-border-soft last:border-0 hover:bg-surface-2/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {record.coverImage ? (
                          <img
                            src={record.coverImage}
                            alt=""
                            className="h-9 w-16 rounded object-cover"
                          />
                        ) : (
                          <div className="h-9 w-16 rounded bg-surface-2" />
                        )}
                        <span className="font-medium text-fg">{record.gameTitle}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(record.date)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
