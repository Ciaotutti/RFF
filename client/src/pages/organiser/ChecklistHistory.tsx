import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import {
  CheckCircle2,
  Clock,
  ChevronDown,
  Sun,
  Moon,
  ClipboardList,
  MessageSquare,
  Loader2,
  XCircle,
} from "lucide-react";
import type { MarketCategory } from "@shared/schema";
import {
  DEFAULT_OPENING_TEMPLATE,
  DEFAULT_CLOSING_TEMPLATE,
  type SiteCheckTemplateCategory,
} from "@shared/site-checks-defaults";

interface ChecklistWithMarket {
  id: string;
  marketId: string;
  type: string;
  items: string | null;
  completedAt: string | null;
  completedBy: string | null;
  marketName: string;
  marketDate: string;
  marketCategoryId: string | null;
}

interface ParsedItems {
  checkedItems: string[];
  itemStatuses: Record<string, string>;
  notes: Record<string, string>;
  generalNotes: string;
}

function buildLabelsFromTemplate(template: SiteCheckTemplateCategory[]): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const cat of template) {
    for (const item of cat.items) {
      labels[item.id] = item.label;
    }
  }
  return labels;
}

function parseItems(items: string | null): ParsedItems {
  if (!items) return { checkedItems: [], itemStatuses: {}, notes: {}, generalNotes: "" };
  try {
    const parsed = JSON.parse(items);
    return {
      checkedItems: parsed.checkedItems || [],
      itemStatuses: parsed.itemStatuses || {},
      notes: parsed.notes || {},
      generalNotes: parsed.generalNotes || "",
    };
  } catch {
    return { checkedItems: [], itemStatuses: {}, notes: {}, generalNotes: "" };
  }
}

function formatDate(dateStr: string) {
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatTime(dateStr: string) {
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function ChecklistDetail({ checklist, labels }: { checklist: ChecklistWithMarket; labels: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const parsed = parseItems(checklist.items);
  const itemIds = new Set([...Object.keys(labels), ...parsed.checkedItems, ...Object.keys(parsed.itemStatuses)]);
  const allItemIds = Array.from(itemIds);
  const isComplete = !!checklist.completedAt;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <div
          className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
          data-testid={`trigger-checklist-${checklist.id}`}
        >
          <div className="flex items-center gap-3">
            {checklist.type === "opening" ? (
              <Sun className="h-4 w-4 text-emerald-500" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
            <span className="font-medium text-sm capitalize">{checklist.type} Checks</span>
            <Badge
              className={
                isComplete
                  ? "bg-green-100 text-green-700 hover:bg-green-100"
                  : "bg-amber-100 text-amber-700 hover:bg-amber-100"
              }
              data-testid={`badge-status-${checklist.id}`}
            >
              {isComplete ? (
                <><CheckCircle2 className="h-3 w-3 mr-1" /> Complete</>
              ) : (
                <><Clock className="h-3 w-3 mr-1" /> Pending</>
              )}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {isComplete && checklist.completedBy && (
              <span className="text-xs text-muted-foreground hidden sm:inline">
                by {checklist.completedBy} at {formatTime(checklist.completedAt!)}
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
            />
          </div>
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="pl-10 pr-3 pb-4 space-y-2">
          {allItemIds.map((itemId) => {
            const status = parsed.itemStatuses[itemId];
            const isChecked = status ? status === "yes" : parsed.checkedItems.includes(itemId);
            const comment = parsed.notes[itemId];
            return (
              <div
                key={itemId}
                className={`p-3 rounded-lg border text-sm ${
                  isChecked
                    ? "border-green-200 bg-green-50/50"
                    : "border-red-200 bg-red-50/50"
                }`}
                data-testid={`history-item-${checklist.id}-${itemId}`}
              >
                <div className="flex items-start gap-2">
                  {isChecked ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <span className={isChecked ? "text-green-800" : "text-red-700"}>
                      {labels[itemId] || itemId}
                    </span>
                    {comment && (
                      <div className="flex items-start gap-1.5 mt-1.5 text-xs text-muted-foreground bg-white/60 rounded p-2 border border-slate-100">
                        <MessageSquare className="h-3 w-3 shrink-0 mt-0.5" />
                        <span>{comment}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {parsed.generalNotes && (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-sm" data-testid={`history-general-notes-${checklist.id}`}>
              <p className="text-xs font-medium text-muted-foreground mb-1">General Notes</p>
              <p className="text-slate-700">{parsed.generalNotes}</p>
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

interface MarketDateGroup {
  marketId: string;
  marketName: string;
  marketDate: string;
  opening: ChecklistWithMarket | null;
  closing: ChecklistWithMarket | null;
}

interface CategoryLabelCache {
  [categoryKey: string]: { opening: Record<string, string>; closing: Record<string, string> };
}

function useCategoryLabels(checklists: ChecklistWithMarket[]) {
  const [labelCache, setLabelCache] = useState<CategoryLabelCache>({});
  const fetchedRef = useRef<Set<string>>(new Set());

  const defaultOpening = buildLabelsFromTemplate(DEFAULT_OPENING_TEMPLATE);
  const defaultClosing = buildLabelsFromTemplate(DEFAULT_CLOSING_TEMPLATE);

  useEffect(() => {
    const categoryIds = new Set<string>();
    for (const cl of checklists) {
      const key = cl.marketCategoryId || "default";
      if (!fetchedRef.current.has(key)) {
        categoryIds.add(key);
      }
    }

    if (categoryIds.size === 0) return;

    for (const catId of Array.from(categoryIds)) {
      fetchedRef.current.add(catId);
      const qs = catId === "default" ? "" : `?categoryId=${catId}`;
      fetch(`/api/site-checks-template${qs}`)
        .then((res) => res.ok ? res.json() : null)
        .then((data) => {
          if (!data) return;
          const opening = data.openingTemplate
            ? buildLabelsFromTemplate(data.openingTemplate)
            : defaultOpening;
          const closing = data.closingTemplate
            ? buildLabelsFromTemplate(data.closingTemplate)
            : defaultClosing;
          setLabelCache((prev) => ({ ...prev, [catId]: { opening, closing } }));
        })
        .catch(() => {});
    }
  }, [checklists]);

  const getLabels = (checklist: ChecklistWithMarket) => {
    const key = checklist.marketCategoryId || "default";
    const cached = labelCache[key];
    const opening = cached?.opening ?? defaultOpening;
    const closing = cached?.closing ?? defaultClosing;
    return checklist.type === "opening" ? opening : closing;
  };

  return { getLabels, defaultOpening, defaultClosing };
}

export default function ChecklistHistory() {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: categories = [] } = useQuery<MarketCategory[]>({
    queryKey: ["/api/market-categories"],
    queryFn: async () => {
      const res = await fetch("/api/market-categories");
      if (!res.ok) throw new Error("Failed to fetch categories");
      return res.json();
    },
  });

  const { data: checklists = [], isLoading } = useQuery<ChecklistWithMarket[]>({
    queryKey: ["/api/checklists", categoryFilter],
    queryFn: async () => {
      const url = categoryFilter && categoryFilter !== "all"
        ? `/api/checklists?categoryId=${categoryFilter}`
        : "/api/checklists";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch checklists");
      return res.json();
    },
  });

  const { getLabels } = useCategoryLabels(checklists);

  const grouped: MarketDateGroup[] = [];
  const groupMap = new Map<string, MarketDateGroup>();

  for (const cl of checklists) {
    const key = `${cl.marketId}`;
    if (!groupMap.has(key)) {
      const group: MarketDateGroup = {
        marketId: cl.marketId,
        marketName: cl.marketName,
        marketDate: cl.marketDate,
        opening: null,
        closing: null,
      };
      groupMap.set(key, group);
      grouped.push(group);
    }
    const group = groupMap.get(key)!;
    if (cl.type === "opening") group.opening = cl;
    if (cl.type === "closing") group.closing = cl;
  }

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Checklist History
            </h1>
            <p className="text-muted-foreground mt-1">
              View all opening and closing checklists across every market day
            </p>
          </div>
          <div className="w-full sm:w-64">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger data-testid="select-category-filter">
                <SelectValue placeholder="All Markets" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Markets</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : grouped.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ClipboardList className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">No checklists found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => {
              const openingDone = !!group.opening?.completedAt;
              const closingDone = !!group.closing?.completedAt;
              const bothDone = openingDone && closingDone;

              return (
                <Card key={group.marketId} data-testid={`card-market-${group.marketId}`}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <CardTitle className="text-base font-semibold">
                          {group.marketName}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(group.marketDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {bothDone ? (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100" data-testid={`badge-all-complete-${group.marketId}`}>
                            <CheckCircle2 className="h-3 w-3 mr-1" /> All Complete
                          </Badge>
                        ) : (
                          <>
                            <Badge
                              className={
                                openingDone
                                  ? "bg-green-100 text-green-700 hover:bg-green-100"
                                  : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                              }
                            >
                              <Sun className="h-3 w-3 mr-1" />
                              {openingDone ? "Opening Done" : group.opening ? "Opening In Progress" : "No Opening"}
                            </Badge>
                            <Badge
                              className={
                                closingDone
                                  ? "bg-green-100 text-green-700 hover:bg-green-100"
                                  : "bg-amber-100 text-amber-700 hover:bg-amber-100"
                              }
                            >
                              <Moon className="h-3 w-3 mr-1" />
                              {closingDone ? "Closing Done" : group.closing ? "Closing In Progress" : "No Closing"}
                            </Badge>
                          </>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="divide-y">
                      {group.opening && <ChecklistDetail checklist={group.opening} labels={getLabels(group.opening)} />}
                      {group.closing && <ChecklistDetail checklist={group.closing} labels={getLabels(group.closing)} />}
                      {!group.opening && !group.closing && (
                        <p className="text-sm text-muted-foreground py-3">No checklists recorded</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </OrganiserLayout>
  );
}
