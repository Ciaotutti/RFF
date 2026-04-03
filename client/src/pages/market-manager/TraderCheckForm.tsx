import { useState, useEffect, useRef, useCallback } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Loader2, ArrowLeft, Save, SendHorizonal, AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Clock, History, Eye, Pencil, AlertCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useParams, useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Trader, TraderCheck, TraderCheckIssue } from "@shared/schema";

interface CheckItem {
  checkId: string;
  category: string;
  label: string;
  response: "yes" | "no" | "na" | null;
  notes: string;
}

const CHECKLIST_TEMPLATE: { category: string; items: string[] }[] = [
  {
    category: "General",
    items: [
      "Correct Food Allergies Signage is displayed (Allergen Matrix or 'Please Ask for information on Allergens' sign)",
      "First Aid kit onsite (blue plasters & burns kit) — required if utilising knives or open flames",
      "Floor matting is installed within the stall (all hot food traders)",
      "Safe distance and protection from customers and cooking equipment (open flame, heat sources, hot liquids). Warning signs used where applicable",
      "RFF Policy maintained (approved food offer / no artificial drinks / biodegradable or compostable packaging & cutlery)",
      "Aprons / Protective Clothing — clean at start of each day, used only for food handling, disposable or cloth (required for all traders handling open food)",
      "Sneeze Guards / Food Covers — clear acrylic or glass sneeze guards, lidded containers or display cases for all open ready-to-eat food",
    ],
  },
  {
    category: "Food Hygiene / Food Safety",
    items: [
      "Fridge Temperature Checks — cold boxes/fridges maintained between 1–8°C (1–5°C good practice), records made at least 2x per day",
      "Freezer Temperature Checks — freezers maintained at -18°C minimum, records made at least 2x per day",
      "Cooked Food — temperature sheets reviewed, checks recorded every 1.5–2h or per batch, 73°C internal temp (or 70°C held for 2+ mins)",
      "Hot Holding — temperature sheets reviewed, checks recorded 3x per day, food held above +63°C, discarded after 2h period",
    ],
  },
  {
    category: "High-Risk Food Traders",
    items: [
      "Dedicated hand-wash sink available",
      "Hot water available at hand-wash station",
      "Handwash soap available at hand-wash station",
    ],
  },
  {
    category: "Gas",
    items: [
      "Correct fire extinguisher for GAS (min 6kg Powder)",
      "Gas fittings/connections — pipes attached with crimps NOT jubilee clips",
      "Gas pipes in good condition — not worn, cracked, holes or DIY repairs (e.g. tape)",
      "Appropriate spanners onsite",
      "Gas check sprays onsite",
      "Gas bottle on flat firm ground",
      "Gas bottle 1m or more away from ignition sources/appliances",
    ],
  },
  {
    category: "Electrical Equipment",
    items: [
      "Correct fire extinguisher for ELECTRICS (min 2kg CO2/Powder)",
      "All electrical equipment is PAT tested (check for PAT sticker, unless appliance less than one year old)",
      "No exposed cabling (coloured insulation/copper wire) — TURN OFF POWER if exposed copper wire found",
      "Setup is fit for purpose — no excessive level of equipment (e.g. 6000W fryer in 3000W rated plug is NOT acceptable)",
    ],
  },
  {
    category: "Fire Fighting Equipment",
    items: [
      "Electrical Appliances — min 2kg CO2/Powder extinguisher present",
      "Gas Appliances — min 6kg Powder extinguisher present",
      "Oil Appliances / Fryers — min 6kg wet chemical and fire blanket present",
    ],
  },
  {
    category: "Low-Risk Food Traders",
    items: [
      "Hand wash available (minimum cold water, soap and basin) — if preparing and handling foods",
      "Using tongs and/or gloves (Nitrile, Latex & Powder free) for all food handling",
      "No hand washing required for wrapped/packaged items only",
      "Regular temperature controls (if using cold storage — check time sheets)",
    ],
  },
  {
    category: "Alcohol Traders",
    items: [
      "Alcohol Signage displayed (legal serving measures & under-18s notice / Challenge 21)",
    ],
  },
];

function buildInitialCheckItems(template?: { category: string; items: string[] }[]): CheckItem[] {
  let id = 0;
  const items: CheckItem[] = [];
  const source = template ?? CHECKLIST_TEMPLATE;
  for (const section of source) {
    for (const label of section.items) {
      items.push({
        checkId: `check-${id++}`,
        category: section.category,
        label,
        response: null,
        notes: "",
      });
    }
  }
  return items;
}

function PreviousIssuesSection({
  issues,
  onResolve,
  onEscalate,
  isPending,
}: {
  issues: TraderCheckIssue[];
  onResolve: (issueId: string, notes: string) => void;
  onEscalate: (issueId: string, notes: string) => void;
  isPending: boolean;
}) {
  const [actionNotes, setActionNotes] = useState<Record<string, string>>({});
  const openIssues = issues.filter((i) => i.status === "open" || i.status === "escalated");

  if (openIssues.length === 0) return null;

  return (
    <Card className="border-amber-300 bg-amber-50/50" data-testid="card-previous-issues">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          Previous Issues ({openIssues.length})
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Outstanding issues from previous checks that need attention
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {openIssues.map((issue) => (
          <div
            key={issue.id}
            className={`p-3 rounded-lg border ${
              issue.status === "escalated"
                ? "border-red-300 bg-red-50/50"
                : "border-amber-200 bg-white"
            }`}
            data-testid={`previous-issue-${issue.id}`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant={issue.status === "escalated" ? "destructive" : "secondary"}
                    className={
                      issue.status === "escalated"
                        ? ""
                        : "bg-amber-100 text-amber-800 hover:bg-amber-100"
                    }
                    data-testid={`badge-issue-status-${issue.id}`}
                  >
                    {issue.status === "escalated" ? "Escalated" : "Open"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {issue.category}
                  </span>
                </div>
                <p className="text-sm font-medium">{issue.label}</p>
                {issue.flaggedNotes && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Flagged: {issue.flaggedNotes}
                  </p>
                )}
                {issue.escalationNotes && (
                  <p className="text-xs text-red-600 mt-1">
                    Escalation: {issue.escalationNotes}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Since {new Date(issue.flaggedDate).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Textarea
                placeholder="Add notes (optional)"
                value={actionNotes[issue.id] || ""}
                onChange={(e) =>
                  setActionNotes((prev) => ({ ...prev, [issue.id]: e.target.value }))
                }
                className="text-[16px] sm:text-sm min-h-[40px] h-10"
                data-testid={`textarea-issue-notes-${issue.id}`}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                  onClick={() => onResolve(issue.id, actionNotes[issue.id] || "")}
                  disabled={isPending}
                  data-testid={`button-resolve-issue-${issue.id}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                  Resolve
                </Button>
                {issue.status !== "escalated" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-700 border-red-300 hover:bg-red-50"
                    onClick={() => onEscalate(issue.id, actionNotes[issue.id] || "")}
                    disabled={isPending}
                    data-testid={`button-escalate-issue-${issue.id}`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                    Escalate
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function IssueHistorySection({ issues }: { issues: TraderCheckIssue[] }) {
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

export default function TraderCheckForm() {
  const { marketId, traderId } = useParams<{ marketId: string; traderId: string }>();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const searchParams = new URLSearchParams(searchString);
  const dateParam = searchParams.get("date") || new Date().toISOString().split("T")[0];
  const isCurrentDay = dateParam === new Date().toISOString().split("T")[0];

  const [checkItems, setCheckItems] = useState<CheckItem[]>(() => buildInitialCheckItems());
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);
  const [templateLoaded, setTemplateLoaded] = useState(false);
  const mergedRef = useRef(false);
  const [visualCheckConfirmed, setVisualCheckConfirmed] = useState(false);
  const [visualCheckNotes, setVisualCheckNotes] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [showValidationWarning, setShowValidationWarning] = useState(false);
  const [unansweredItems, setUnansweredItems] = useState<CheckItem[]>([]);

  const draftKey = `hs-check-draft-${marketId}-${traderId}-${dateParam}`;

  const saveDraft = useCallback(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        checkItems,
        collapsedCategories,
        visualCheckConfirmed,
        visualCheckNotes,
      }));
    } catch {}
  }, [draftKey, checkItems, collapsedCategories, visualCheckConfirmed, visualCheckNotes]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
  }, [draftKey]);

  const loadDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return null;
      return JSON.parse(raw) as {
        checkItems: CheckItem[];
        collapsedCategories: Record<string, boolean>;
        visualCheckConfirmed: boolean;
        visualCheckNotes: string;
      };
    } catch {
      return null;
    }
  }, [draftKey]);

  const { data: marketData } = useQuery<{ categoryId?: string }>({
    queryKey: [`/api/markets/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const marketCategoryId = marketData?.categoryId || undefined;

  const { data: checklistTemplateData } = useQuery<{ template: { category: string; items: string[] }[] | null }>({
    queryKey: ["/api/hs-checklist-template", marketCategoryId],
    queryFn: async () => {
      try {
        const catQs = marketCategoryId ? `?categoryId=${marketCategoryId}` : "";
        const res = await fetch(`/api/hs-checklist-template${catQs}`);
        if (!res.ok) return { template: null };
        const data = await res.json();
        if (data.template === null && marketCategoryId) {
          const fallback = await fetch("/api/hs-checklist-template");
          if (fallback.ok) return fallback.json();
        }
        return data;
      } catch {
        return { template: null };
      }
    },
    staleTime: 5 * 60 * 1000,
    enabled: marketData !== undefined,
  });

  const { data: trader, isLoading: loadingTrader } = useQuery<Trader>({
    queryKey: [`/api/traders/${traderId}`],
    queryFn: async () => {
      const res = await fetch(`/api/traders/${traderId}`);
      if (!res.ok) throw new Error("Failed to fetch trader");
      return res.json();
    },
  });

  const { data: existingCheck, isLoading: loadingCheck } = useQuery<TraderCheck | null>({
    queryKey: [`/api/markets/${marketId}/trader-checks/${traderId}`, dateParam],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks/${traderId}?date=${dateParam}`);
      if (!res.ok) throw new Error("Failed to fetch check");
      return res.json();
    },
  });

  const { data: fullCheckStatus, isLoading: loadingFullCheckStatus } = useQuery<{ hasFullCheck: boolean }>({
    queryKey: [`/api/markets/${marketId}/trader-checks/${traderId}/has-full-check`, dateParam],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks/${traderId}/has-full-check?date=${dateParam}`);
      if (!res.ok) throw new Error("Failed to check status");
      return res.json();
    },
  });

  useEffect(() => {
    if (loaded && !existingCheck) {
      saveDraft();
    }
  }, [loaded, existingCheck, checkItems, collapsedCategories, visualCheckConfirmed, visualCheckNotes, saveDraft]);

  const { data: issues = [], isLoading: loadingIssues } = useQuery<TraderCheckIssue[]>({
    queryKey: [`/api/markets/${marketId}/issues`, traderId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/issues?traderId=${traderId}`);
      if (!res.ok) throw new Error("Failed to fetch issues");
      return res.json();
    },
  });

  const isVisualCheck = fullCheckStatus?.hasFullCheck === true &&
    existingCheck?.checkType !== "full" &&
    !(existingCheck?.checkType === "full" && existingCheck?.status === "submitted");

  useEffect(() => {
    setIsEditing(false);
    setLoaded(false);
    setTemplateLoaded(false);
    setCollapsedCategories({});
    mergedRef.current = false;
  }, [traderId, dateParam]);

  useEffect(() => {
    if (mergedRef.current) return;
    if (checklistTemplateData === undefined) return;
    if (existingCheck === undefined) return;
    if (trader === undefined) return;

    mergedRef.current = true;

    let resolvedItems: CheckItem[];

    if (existingCheck) {
      if (existingCheck.checkType === "visual") {
        setVisualCheckConfirmed(existingCheck.status === "submitted");
        setVisualCheckNotes(existingCheck.visualCheckNotes || "");
        resolvedItems = buildInitialCheckItems(checklistTemplateData.template && checklistTemplateData.template.length > 0 ? checklistTemplateData.template : undefined);
      } else {
        const saved = existingCheck.checkItems as CheckItem[];
        if (Array.isArray(saved) && saved.length > 0) {
          resolvedItems = saved;
        } else {
          const apiTemplate = checklistTemplateData.template;
          resolvedItems = buildInitialCheckItems(apiTemplate && apiTemplate.length > 0 ? apiTemplate : undefined);
        }
      }
    } else {
      const draft = loadDraft();
      if (draft && Array.isArray(draft.checkItems) && draft.checkItems.length > 0) {
        resolvedItems = draft.checkItems;
        setVisualCheckConfirmed(draft.visualCheckConfirmed ?? false);
        setVisualCheckNotes(draft.visualCheckNotes ?? "");
      } else {
        const apiTemplate = checklistTemplateData.template;
        resolvedItems = buildInitialCheckItems(apiTemplate && apiTemplate.length > 0 ? apiTemplate : undefined);
      }
    }

    const initialCollapsed: Record<string, boolean> = {};
    const categoryGroups: Record<string, CheckItem[]> = {};
    for (const item of resolvedItems) {
      if (!categoryGroups[item.category]) categoryGroups[item.category] = [];
      categoryGroups[item.category].push(item);
    }

    for (const [cat, items] of Object.entries(categoryGroups)) {
      const allNa = items.length > 0 && items.every((i) => i.response === "na");
      if (allNa) {
        initialCollapsed[cat] = true;
      }
    }

    if (!existingCheck && trader) {
      const draft = loadDraft();
      if (draft && Array.isArray(draft.checkItems) && draft.checkItems.length > 0) {
        if (draft.collapsedCategories) {
          Object.assign(initialCollapsed, draft.collapsedCategories);
        }
      } else {
        if (trader.gasUsage === false && categoryGroups["Gas"]) {
          initialCollapsed["Gas"] = true;
          resolvedItems = resolvedItems.map((item) =>
            item.category === "Gas" ? { ...item, response: "na" as const } : item
          );
        }
      }
    }

    setCheckItems(resolvedItems);
    setCollapsedCategories(initialCollapsed);
    setLoaded(true);
    setTemplateLoaded(true);
  }, [existingCheck, checklistTemplateData, trader, loadDraft]);

  const saveMutation = useMutation({
    mutationFn: async (status: "draft" | "submitted") => {
      const body = isVisualCheck
        ? {
            checkItems: [],
            checkType: "visual" as const,
            visualCheckNotes,
            checkDate: dateParam,
            status,
            submittedBy: "Market Manager",
          }
        : {
            checkItems,
            checkType: "full" as const,
            checkDate: dateParam,
            status,
            submittedBy: "Market Manager",
          };
      const res = await fetch(`/api/markets/${marketId}/trader-checks/${traderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await throwIfFetchFailed(res, "Failed to save");
      return res.json();
    },
    onSuccess: (_, status) => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/trader-checks`] });
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/trader-checks/${traderId}`] });
      setIsEditing(false);
      if (status === "submitted") {
        clearDraft();
        toast({ title: isVisualCheck ? "Visual check submitted" : "Check submitted", description: isVisualCheck ? "Visual check has been recorded." : "Trader check has been submitted successfully." });
        navigate(`/market-manager/${marketId}/trader-checks`);
      } else {
        toast({ title: "Draft saved", description: "Your progress has been saved." });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const issueActionMutation = useMutation({
    mutationFn: async ({
      issueId,
      status,
      notes,
    }: {
      issueId: string;
      status: "resolved" | "escalated";
      notes: string;
    }) => {
      const body: Record<string, string> = { status, resolvedBy: "Market Manager" };
      if (notes) {
        body.notes = notes;
      }
      const res = await fetch(`/api/markets/${marketId}/issues/${issueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await throwIfFetchFailed(res, "Failed to update issue");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/issues`] });
      toast({ title: "Issue updated", description: "The issue status has been updated." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleResolveIssue = (issueId: string, notes: string) => {
    issueActionMutation.mutate({ issueId, status: "resolved", notes });
  };

  const handleEscalateIssue = (issueId: string, notes: string) => {
    issueActionMutation.mutate({ issueId, status: "escalated", notes });
  };

  const openIssueCheckItemIds = new Set(
    issues
      .filter((i) => i.status === "open" || i.status === "escalated")
      .map((i) => i.checkItemId)
  );

  const getItemBorderClass = (checkId: string) => {
    if (!openIssueCheckItemIds.has(checkId)) return "";
    const issue = issues.find(
      (i) => i.checkItemId === checkId && (i.status === "open" || i.status === "escalated")
    );
    if (issue?.status === "escalated") return "border-l-4 border-l-red-500 pl-3";
    return "border-l-4 border-l-amber-500 pl-3";
  };

  const updateItem = (checkId: string, field: "response" | "notes", value: string) => {
    setCheckItems((prev) =>
      prev.map((item) =>
        item.checkId === checkId ? { ...item, [field]: value } : item
      )
    );
  };

  const toggleCategoryApplies = (category: string, applies: boolean) => {
    if (applies) {
      setCollapsedCategories((prev) => ({ ...prev, [category]: false }));
      setCheckItems((prev) =>
        prev.map((item) =>
          item.category === category && item.response === "na"
            ? { ...item, response: null }
            : item
        )
      );
    } else {
      setCollapsedCategories((prev) => ({ ...prev, [category]: true }));
      setCheckItems((prev) =>
        prev.map((item) =>
          item.category === category
            ? { ...item, response: "na" as const }
            : item
        )
      );
    }
  };

  const isSubmitted = existingCheck?.status === "submitted";
  const isFormLocked = (isSubmitted && !isEditing) || !isCurrentDay;

  const getUnansweredItems = () => {
    return checkItems.filter(item => !item.response);
  };

  const handleSaveDraft = () => {
    const unanswered = getUnansweredItems();
    if (unanswered.length > 0) {
      toast({
        title: "Incomplete items",
        description: `${unanswered.length} check item${unanswered.length === 1 ? " has" : "s have"} not been answered yet.`,
        variant: "default",
      });
    }
    saveMutation.mutate("draft");
  };

  const handleSubmit = () => {
    const unanswered = getUnansweredItems();
    if (unanswered.length > 0) {
      setUnansweredItems(unanswered);
      setShowValidationWarning(true);
      return;
    }
    saveMutation.mutate("submitted");
  };

  const confirmSubmitWithUnanswered = () => {
    setShowValidationWarning(false);
    saveMutation.mutate("submitted");
  };

  const formattedDate = new Date(dateParam + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  if (loadingTrader || loadingCheck || loadingIssues || loadingFullCheckStatus) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  const categories = Array.from(new Set(checkItems.map((item) => item.category)));

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/market-manager/${marketId}/trader-checks`)}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">
              {isVisualCheck ? "Visual Check" : "Trader Check"}
            </h1>
            <p className="text-muted-foreground text-sm">{formattedDate}</p>
          </div>
        </div>

        {trader && (
          <Card data-testid="card-trader-info">
            <CardContent className="flex items-center gap-4 py-4">
              <Avatar className="h-14 w-14">
                <AvatarFallback className="text-lg font-semibold">
                  {trader.businessName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-lg font-semibold" data-testid="text-trader-business">{trader.businessName}</h2>
                <p className="text-sm text-muted-foreground">{trader.contactName} · {trader.phone}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="secondary">{trader.category}</Badge>
                  {isVisualCheck && (
                    <Badge className="bg-blue-100 text-blue-700">
                      <Eye className="h-3 w-3 mr-1" />
                      Visual Check
                    </Badge>
                  )}
                  {isSubmitted && !isEditing && (
                    <Badge className="bg-emerald-100 text-emerald-700">Submitted</Badge>
                  )}
                  {isEditing && (
                    <Badge className="bg-amber-100 text-amber-700">Editing</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!isCurrentDay && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="banner-readonly">
            <Eye className="h-5 w-5 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-700 font-medium">
              You are viewing {dateParam < new Date().toISOString().split("T")[0] ? "a past" : "an upcoming"} day — this checklist is read-only
            </p>
          </div>
        )}

        <PreviousIssuesSection
          issues={issues}
          onResolve={handleResolveIssue}
          onEscalate={handleEscalateIssue}
          isPending={issueActionMutation.isPending}
        />

        {isVisualCheck ? (
          <>
            <Card data-testid="card-visual-check">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Eye className="h-5 w-5 text-blue-600" />
                  Visual Inspection
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  A full check was completed on a previous day. Confirm you have visually inspected this trader today.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30" data-testid="visual-check-confirmation">
                  <Checkbox
                    id="visual-check-confirmed"
                    checked={visualCheckConfirmed}
                    onCheckedChange={(checked) => setVisualCheckConfirmed(checked === true)}
                    disabled={isFormLocked}
                    data-testid="checkbox-visual-confirmed"
                  />
                  <Label htmlFor="visual-check-confirmed" className="text-sm font-medium cursor-pointer flex-1">
                    I have completed a visual check of this trader's stall
                  </Label>
                  {visualCheckConfirmed && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="visual-notes" className="text-sm font-medium">
                    Feedback / Notes
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Record any observations, concerns, or follow-up actions from your visual inspection
                  </p>
                  <Textarea
                    id="visual-notes"
                    placeholder="Any issues noticed, feedback, or comments..."
                    value={visualCheckNotes}
                    onChange={(e) => setVisualCheckNotes(e.target.value)}
                    rows={4}
                    disabled={isFormLocked}
                    className="text-[16px] sm:text-sm"
                    data-testid="textarea-visual-notes"
                  />
                </div>
              </CardContent>
            </Card>

            <IssueHistorySection issues={issues} />

            {isFormLocked && isCurrentDay && isSubmitted ? (
              <div className="flex justify-center sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  data-testid="button-edit-checklist"
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit Checklist
                </Button>
              </div>
            ) : !isFormLocked ? (
              <div className="flex flex-col sm:flex-row gap-3 sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => saveMutation.mutate("draft")}
                  disabled={saveMutation.isPending}
                  data-testid="button-save-draft"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Draft
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => saveMutation.mutate("submitted")}
                  disabled={saveMutation.isPending || !visualCheckConfirmed}
                  data-testid="button-submit"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <SendHorizonal className="h-4 w-4 mr-2" />
                  )}
                  Submit Visual Check
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <>
            {categories.map((category) => {
              const items = checkItems.filter((item) => item.category === category);
              const isCategoryCollapsed = collapsedCategories[category] === true;
              const categorySlug = category.toLowerCase().replace(/[\s\/]+/g, "-");
              return (
                <Card key={category} data-testid={`card-category-${categorySlug}`}>
                  <CardHeader>
                    <div className="flex items-center flex-wrap gap-3">
                      <CardTitle className="text-base">{category}</CardTitle>
                      {!isFormLocked && (
                        <div className="flex items-center gap-1 shrink-0" data-testid={`toggle-applies-${categorySlug}`}>
                          <button
                            type="button"
                            onClick={() => toggleCategoryApplies(category, true)}
                            className={`px-3 py-1 text-xs font-medium rounded-l-md border transition-colors ${
                              !isCategoryCollapsed
                                ? "bg-emerald-100 text-emerald-700 border-emerald-300"
                                : "bg-white text-gray-500 border-gray-300 hover:bg-gray-50"
                            }`}
                            data-testid={`button-applies-yes-${categorySlug}`}
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCategoryApplies(category, false)}
                            className={`px-3 py-1 text-xs font-medium rounded-r-md border border-l-0 transition-colors ${
                              isCategoryCollapsed
                                ? "bg-gray-200 text-gray-700 border-gray-400"
                                : "bg-white text-gray-500 border-gray-300 hover:bg-gray-50"
                            }`}
                            data-testid={`button-applies-na-${categorySlug}`}
                          >
                            N/A
                          </button>
                        </div>
                      )}
                      {isCategoryCollapsed && (
                        <Badge
                          variant="secondary"
                          className="bg-gray-100 text-gray-500 hover:bg-gray-100 shrink-0"
                          data-testid={`badge-na-${categorySlug}`}
                        >
                          N/A
                        </Badge>
                      )}
                      {isFormLocked && isCategoryCollapsed && (
                        <span className="text-xs text-gray-400 shrink-0">Section not applicable</span>
                      )}
                    </div>
                  </CardHeader>
                  {!isCategoryCollapsed && (
                    <CardContent className="space-y-6">
                      {items.map((item, idx) => {
                        const borderClass = getItemBorderClass(item.checkId);
                        const hasOpenIssue = openIssueCheckItemIds.has(item.checkId);
                        const isUnanswered = !item.response && !isFormLocked;
                        return (
                          <div
                            key={item.checkId}
                            className={`space-y-2 pb-4 border-b last:border-0 last:pb-0 ${borderClass} ${isUnanswered ? "bg-amber-50/50 rounded-lg px-2 py-2 -mx-2" : ""}`}
                            data-testid={`check-item-${item.checkId}`}
                          >
                            <div className="flex items-start gap-2">
                              <Label className="text-sm font-medium leading-snug block flex-1">
                                {idx + 1}. {item.label}
                              </Label>
                              {hasOpenIssue && (
                                <Badge
                                  variant="secondary"
                                  className={
                                    issues.find(
                                      (i) =>
                                        i.checkItemId === item.checkId && i.status === "escalated"
                                    )
                                      ? "bg-red-100 text-red-700 hover:bg-red-100 shrink-0"
                                      : "bg-amber-100 text-amber-800 hover:bg-amber-100 shrink-0"
                                  }
                                  data-testid={`badge-item-issue-${item.checkId}`}
                                >
                                  {issues.find(
                                    (i) =>
                                      i.checkItemId === item.checkId && i.status === "escalated"
                                  )
                                    ? "Escalated"
                                    : "Open Issue"}
                                </Badge>
                              )}
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                              <RadioGroup
                                value={item.response || ""}
                                onValueChange={(val) => updateItem(item.checkId, "response", val)}
                                className="flex gap-4"
                                disabled={isFormLocked}
                              >
                                <div className="flex items-center gap-1.5">
                                  <RadioGroupItem value="yes" id={`${item.checkId}-yes`} data-testid={`radio-yes-${item.checkId}`} />
                                  <Label htmlFor={`${item.checkId}-yes`} className="text-sm cursor-pointer">Yes</Label>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <RadioGroupItem value="no" id={`${item.checkId}-no`} data-testid={`radio-no-${item.checkId}`} />
                                  <Label htmlFor={`${item.checkId}-no`} className="text-sm cursor-pointer">No</Label>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <RadioGroupItem value="na" id={`${item.checkId}-na`} data-testid={`radio-na-${item.checkId}`} />
                                  <Label htmlFor={`${item.checkId}-na`} className="text-sm cursor-pointer">N/A</Label>
                                </div>
                              </RadioGroup>
                              <Input
                                placeholder="Notes (optional)"
                                value={item.notes}
                                onChange={(e) => updateItem(item.checkId, "notes", e.target.value)}
                                className="flex-1 text-[16px] sm:text-sm"
                                disabled={isFormLocked}
                                data-testid={`input-notes-${item.checkId}`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  )}
                </Card>
              );
            })}

            <IssueHistorySection issues={issues} />

            {isFormLocked && isCurrentDay && isSubmitted ? (
              <div className="flex justify-center sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                  data-testid="button-edit-checklist"
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit Checklist
                </Button>
              </div>
            ) : !isFormLocked ? (
              <div className="flex flex-col sm:flex-row gap-3 sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleSaveDraft()}
                  disabled={saveMutation.isPending}
                  data-testid="button-save-draft"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Draft
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => handleSubmit()}
                  disabled={saveMutation.isPending}
                  data-testid="button-submit"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <SendHorizonal className="h-4 w-4 mr-2" />
                  )}
                  Submit
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <AlertDialog open={showValidationWarning} onOpenChange={setShowValidationWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Unanswered Check Items
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <p className="mb-3">
                  {unansweredItems.length} check item{unansweredItems.length === 1 ? " has" : "s have"} not been answered (no Yes/No/N/A selected). Are you sure you want to submit?
                </p>
                <div className="max-h-48 overflow-y-auto space-y-1.5">
                  {unansweredItems.map((item) => (
                    <div key={item.checkId} className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded px-2 py-1.5">
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-submit">Go Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmSubmitWithUnanswered}
              className="bg-amber-600 hover:bg-amber-700"
              data-testid="button-confirm-submit"
            >
              Submit Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MarketManagerLayout>
  );
}
