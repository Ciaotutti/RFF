import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight, Clock, History } from "lucide-react";
import type { TraderCheckIssue } from "@shared/schema";

export function IssueHistorySection({ issues }: { issues: TraderCheckIssue[] }) {
  const [isOpen, setIsOpen] = useState(false);

  if (issues.length === 0) return null;

  const grouped: Record<string, TraderCheckIssue[]> = {};
  for (const issue of issues) {
    const dateKey = issue.flaggedDate;
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(issue);
  }

  const sortedDates = Object.keys(grouped).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card data-testid="card-issue-history">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardTitle className="text-base flex items-center gap-2">
              <History className="h-5 w-5 text-muted-foreground" />
              Issue History ({issues.length})
              {isOpen ? (
                <ChevronDown className="h-4 w-4 ml-auto text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
              )}
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-4 pt-0">
            {sortedDates.map((dateKey) => (
              <div key={dateKey} data-testid={`issue-history-date-${dateKey}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm font-semibold text-muted-foreground">
                    {new Date(dateKey).toLocaleDateString("en-GB", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="ml-5 space-y-2 border-l-2 border-muted pl-4">
                  {grouped[dateKey].map((issue) => (
                    <div
                      key={issue.id}
                      className="text-sm space-y-1"
                      data-testid={`issue-history-item-${issue.id}`}
                    >
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            issue.status === "resolved"
                              ? "secondary"
                              : issue.status === "escalated"
                              ? "destructive"
                              : "secondary"
                          }
                          className={
                            issue.status === "resolved"
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                              : issue.status === "open"
                              ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                              : ""
                          }
                          data-testid={`badge-history-status-${issue.id}`}
                        >
                          {issue.status}
                        </Badge>
                        <span className="font-medium">{issue.label}</span>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        <p>Category: {issue.category}</p>
                        {issue.flaggedNotes && <p>Notes: {issue.flaggedNotes}</p>}
                        {issue.resolvedDate && (
                          <p>
                            Resolved:{" "}
                            {new Date(issue.resolvedDate).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                            })}
                            {issue.resolvedBy ? ` by ${issue.resolvedBy}` : ""}
                          </p>
                        )}
                        {issue.resolutionNotes && (
                          <p>Resolution: {issue.resolutionNotes}</p>
                        )}
                        {issue.escalationNotes && (
                          <p className="text-red-600">
                            Escalation: {issue.escalationNotes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
