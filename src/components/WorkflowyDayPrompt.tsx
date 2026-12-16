import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, formatDay } from "@/lib/dates";
import type { WorkflowySync } from "../hooks/useWorkflowySync";

// Shown at the top of today's page when the saved Workflowy node was
// picked on an earlier day. Workflowy keeps a node per day, so rather
// than sync yesterday's tasks into today the app asks: paste today's
// node, or say the old one still applies.
function WorkflowyDayPrompt({
  sync,
  today,
  nodeDate,
}: {
  sync: WorkflowySync;
  today: string;
  // The day the saved node was picked for; blank if it predates this prompt
  nodeDate: string;
}) {
  const { syncNow, syncWithNode, syncing, error } = sync;
  const [draft, setDraft] = useState("");

  const submit = () => {
    if (draft.trim() && !syncing) syncWithNode(draft);
  };

  const previous = !nodeDate
    ? "the saved node"
    : nodeDate === addDays(today, -1)
      ? "yesterday's node"
      : `the node from ${formatDay(nodeDate)}`;

  return (
    <div
      className="mb-4 rounded-lg border bg-muted/40 p-3 space-y-2"
      data-testid="workflowy-day-prompt"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="text-sm">
        <span className="font-medium">New day.</span>{" "}
        <span className="text-muted-foreground">
          Paste today's Workflowy node to sync it with this page.
        </span>
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Today's node link or UUID..."
          className="flex-1 min-w-48 h-8 text-sm"
          aria-label="Today's Workflowy node"
        />
        <Button size="sm" onClick={submit} disabled={syncing || !draft.trim()}>
          {syncing ? "Syncing..." : "Sync"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => syncNow()}
          disabled={syncing}
        >
          Keep {previous}
        </Button>
      </div>
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}

export default WorkflowyDayPrompt;
