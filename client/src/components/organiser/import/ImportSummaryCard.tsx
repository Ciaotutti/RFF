import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import type { ImportSummary, InviteSummary } from "./types";
import { csvEscape } from "./types";

interface ImportSummaryCardProps {
  summary: ImportSummary;
  inviteSummary: InviteSummary | null;
  isSendingInvites: boolean;
  bulkInviteEnabled: boolean;
  onSendInvites: () => void;
  onReset: () => void;
}

export function ImportSummaryCard({
  summary,
  inviteSummary,
  isSendingInvites,
  bulkInviteEnabled,
  onSendInvites,
  onReset,
}: ImportSummaryCardProps) {
  return (
    <div className="bg-white border rounded-lg p-8 shadow-sm max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h2 className="text-xl font-semibold">Import Complete</h2>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50 border border-emerald-200" data-testid="summary-created">
          <span className="text-sm font-medium text-emerald-700">New traders created</span>
          <Badge className="bg-emerald-600 text-white text-sm px-3">{summary.created}</Badge>
        </div>
        {summary.createdReview > 0 && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="summary-review">
            <span className="text-sm font-medium text-amber-700">Created &mdash; needs review</span>
            <Badge className="bg-amber-500 text-white text-sm px-3">{summary.createdReview}</Badge>
          </div>
        )}
        {summary.matchedExisting > 0 && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200" data-testid="summary-matched">
            <span className="text-sm font-medium text-blue-700">Existing traders &mdash; access granted</span>
            <Badge className="bg-blue-600 text-white text-sm px-3">{summary.matchedExisting}</Badge>
          </div>
        )}
        {summary.cannotProcess > 0 && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200" data-testid="summary-cannot-process">
            <span className="text-sm font-medium text-red-700">Could not be processed</span>
            <Badge variant="destructive" className="text-sm px-3">{summary.cannotProcess}</Badge>
          </div>
        )}
        {summary.errors > 0 && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200" data-testid="summary-errors">
            <span className="text-sm font-medium text-red-700">Failed</span>
            <Badge variant="destructive" className="text-sm px-3">{summary.errors}</Badge>
          </div>
        )}
      </div>

      {summary.createdTraders && summary.createdTraders.length > 0 && (
        <div data-testid="summary-section-created">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">Created traders ({summary.createdTraders.length})</p>
          <ul className="text-sm border rounded-md divide-y">
            {summary.createdTraders.map((t, i) => (
              <li key={t.id || i} className="px-3 py-2 flex items-center justify-between gap-2">
                <Link href={`/organiser/traders/${t.id}`} className="text-primary hover:underline truncate" data-testid={`link-created-${i}`}>
                  {t.name}
                </Link>
                {t.needsReview && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] px-1.5 py-0">
                    Needs review
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.matchedTraders && summary.matchedTraders.length > 0 && (
        <div data-testid="summary-section-matched">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 mb-2">Existing traders &mdash; access granted ({summary.matchedTraders.length})</p>
          <ul className="text-sm border rounded-md divide-y">
            {summary.matchedTraders.map((t, i) => (
              <li key={t.id || i} className="px-3 py-2 flex items-center justify-between gap-2">
                {t.id && !t.id.startsWith('inbatch-') ? (
                  <Link href={`/organiser/traders/${t.id}`} className="text-primary hover:underline truncate" data-testid={`link-matched-${i}`}>
                    {t.name}
                  </Link>
                ) : (
                  <span className="truncate" data-testid={`text-matched-${i}`}>{t.name}</span>
                )}
                <span className="text-xs text-muted-foreground">
                  {t.grantedCategoryIds.length > 0
                    ? `+${t.grantedCategoryIds.length} categor${t.grantedCategoryIds.length === 1 ? 'y' : 'ies'}`
                    : 'no new access'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.cannotProcessRows && summary.cannotProcessRows.length > 0 && (
        <div data-testid="summary-section-cannot-process">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700 mb-2">Could not be processed ({summary.cannotProcessRows.length})</p>
          <ul className="text-sm border rounded-md divide-y">
            {summary.cannotProcessRows.map((r, i) => (
              <li key={i} className="px-3 py-2 flex flex-col">
                <span className="font-medium truncate">{r.name}</span>
                {r.reasons.length > 0 && (
                  <span className="text-xs text-muted-foreground">{r.reasons.join('; ')}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-center">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const lines: string[] = ["category,name,detail"];
            for (const t of summary.createdTraders) lines.push(`created,${csvEscape(t.name)},${t.needsReview ? 'needs review' : ''}`);
            for (const t of summary.matchedTraders) lines.push(`matched_existing,${csvEscape(t.name)},granted ${t.grantedCategoryIds.length} categor${t.grantedCategoryIds.length === 1 ? 'y' : 'ies'}`);
            for (const r of summary.cannotProcessRows) lines.push(`cannot_process,${csvEscape(r.name)},${csvEscape(r.reasons.join('; '))}`);
            const blob = new Blob([lines.join("\n")], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `trader-import-summary-${new Date().toISOString().slice(0,10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          data-testid="button-download-summary-csv"
        >
          Download summary as CSV
        </Button>
      </div>

      {!inviteSummary ? (
        <>
          <p className="text-sm text-muted-foreground text-center">
            All imported traders will be created as <strong>Active</strong>. They must be added to a market before they can be invited.
          </p>

          {bulkInviteEnabled && summary.createdTraders && summary.createdTraders.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center space-y-3">
              <p className="text-sm font-medium text-blue-700">
                Would you like to send invite emails to all {summary.createdTraders.length} imported trader{summary.createdTraders.length !== 1 ? "s" : ""} now?
              </p>
              <Button
                onClick={onSendInvites}
                disabled={isSendingInvites}
                className="bg-blue-600 hover:bg-blue-700"
                data-testid="button-send-invites-now"
              >
                {isSendingInvites ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending Invites...</>
                ) : (
                  <><Mail className="h-4 w-4 mr-2" /> Send Invites to All {summary.createdTraders.length} Traders</>
                )}
              </Button>
              <p className="text-xs text-blue-500">You can also do this later from the Traders page</p>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50 border border-blue-200" data-testid="summary-invites-sent">
            <span className="text-sm font-medium text-blue-700">Invites sent</span>
            <Badge className="bg-blue-600 text-white text-sm px-3">{inviteSummary.sent}</Badge>
          </div>
          {inviteSummary.failed > 0 && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-200" data-testid="summary-invites-failed">
              <span className="text-sm font-medium text-red-700">Failed to send</span>
              <Badge variant="destructive" className="text-sm px-3">{inviteSummary.failed}</Badge>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 justify-center">
        <Button variant="outline" onClick={onReset} data-testid="button-import-more">
          Import More
        </Button>
        <Link href="/organiser/traders">
          <Button data-testid="button-go-to-traders">
            Go to Traders
          </Button>
        </Link>
      </div>
    </div>
  );
}
