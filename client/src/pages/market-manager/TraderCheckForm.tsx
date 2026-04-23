import { useState, useEffect, useRef, useCallback } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { submitOfflineFirst } from "@/lib/offline/submit";
import OfflineStatusPill from "@/components/OfflineStatusPill";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useWriteDisabled } from "@/hooks/useMarketStartGate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Loader2, ArrowLeft, Save, SendHorizonal, AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Eye, Pencil, AlertCircle, MessageSquare, Camera, Image as ImageIcon, MinusCircle, XCircle } from "lucide-react";
import { IssueHistorySection } from "@/components/IssueHistorySection";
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
import { useAuth } from "@/hooks/useAuth";
import type { Trader, TraderCheck, TraderCheckIssue } from "@shared/schema";
import { ChecklistErrorBoundary } from "@/components/ChecklistErrorBoundary";

interface CheckItem {
  checkId: string;
  category: string;
  label: string;
  response: "yes" | "no" | "na" | null;
  notes: string;
  photoIds?: string[];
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

function CurrentIssuesSection({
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
  const [isOpen, setIsOpen] = useState(false);
  const openIssues = issues.filter((i) => i.status === "open" || i.status === "escalated");

  if (openIssues.length === 0) return null;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="border-amber-300 bg-amber-50/50" data-testid="card-current-issues">
        <CollapsibleTrigger asChild>
          <CardHeader className="pb-3 cursor-pointer hover:bg-amber-100/30 transition-colors">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Current Issues ({openIssues.length})
              {isOpen ? (
                <ChevronDown className="h-4 w-4 ml-auto text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 ml-auto text-muted-foreground" />
              )}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Outstanding issues from previous checks that need attention
            </p>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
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
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

function TraderCheckFormInner() {
  const { marketId, traderId } = useParams<{ marketId: string; traderId: string }>();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const writeDisabled = useWriteDisabled();
  const { user } = useAuth();
  const managerName = user?.name || user?.email || "Market Manager";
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
  const [forceFullCheck, setForceFullCheck] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showValidationWarning, setShowValidationWarning] = useState(false);
  const [unansweredItems, setUnansweredItems] = useState<CheckItem[]>([]);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [showNoteFor, setShowNoteFor] = useState<Record<string, boolean>>({});
  const [openPhotoMenu, setOpenPhotoMenu] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const draftKey = `hs-check-draft-${marketId}-${traderId}-${dateParam}`;

  const saveDraft = useCallback(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        checkItems,
        collapsedCategories,
        visualCheckConfirmed,
        visualCheckNotes,
        forceFullCheck,
      }));
    } catch {}
  }, [draftKey, checkItems, collapsedCategories, visualCheckConfirmed, visualCheckNotes, forceFullCheck]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
  }, [draftKey]);

  const loadDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        localStorage.removeItem(draftKey);
        return null;
      }
      if (!Array.isArray(parsed.checkItems)) {
        localStorage.removeItem(draftKey);
        return null;
      }
      const validResponses = new Set(["yes", "no", "na", null]);
      for (const item of parsed.checkItems) {
        if (!item || typeof item !== "object" || typeof item.checkId !== "string" || typeof item.category !== "string" || typeof item.label !== "string") {
          localStorage.removeItem(draftKey);
          return null;
        }
        if (!validResponses.has(item.response)) {
          localStorage.removeItem(draftKey);
          return null;
        }
        if (typeof item.notes !== "string") {
          localStorage.removeItem(draftKey);
          return null;
        }
      }
      if (parsed.collapsedCategories !== undefined && (typeof parsed.collapsedCategories !== "object" || parsed.collapsedCategories === null)) {
        localStorage.removeItem(draftKey);
        return null;
      }
      if (parsed.collapsedCategories) {
        for (const v of Object.values(parsed.collapsedCategories)) {
          if (typeof v !== "boolean") {
            localStorage.removeItem(draftKey);
            return null;
          }
        }
      }
      if (parsed.visualCheckConfirmed !== undefined && typeof parsed.visualCheckConfirmed !== "boolean") {
        localStorage.removeItem(draftKey);
        return null;
      }
      if (parsed.visualCheckNotes !== undefined && typeof parsed.visualCheckNotes !== "string") {
        localStorage.removeItem(draftKey);
        return null;
      }
      if (parsed.forceFullCheck !== undefined && typeof parsed.forceFullCheck !== "boolean") {
        localStorage.removeItem(draftKey);
        return null;
      }
      return parsed as {
        checkItems: CheckItem[];
        collapsedCategories: Record<string, boolean>;
        visualCheckConfirmed: boolean;
        visualCheckNotes: string;
        forceFullCheck?: boolean;
      };
    } catch {
      try { localStorage.removeItem(draftKey); } catch {}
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

  const userHasEditedRef = useRef(false);
  const draftSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (!userHasEditedRef.current) {
      userHasEditedRef.current = true;
      return;
    }
    if (existingCheck) return;
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = setTimeout(() => {
      saveDraft();
    }, 750);
  }, [loaded, existingCheck, checkItems, collapsedCategories, visualCheckConfirmed, visualCheckNotes, saveDraft]);

  const { data: issues = [], isLoading: loadingIssues } = useQuery<TraderCheckIssue[]>({
    queryKey: [`/api/markets/${marketId}/issues`, traderId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/issues?traderId=${traderId}`);
      if (!res.ok) throw new Error("Failed to fetch issues");
      return res.json();
    },
  });

  const hasPriorFullCheck = fullCheckStatus?.hasFullCheck === true;
  const isVisualCheck = hasPriorFullCheck &&
    !forceFullCheck &&
    !(existingCheck?.checkType === "full" && existingCheck?.status === "submitted");

  useEffect(() => {
    setIsEditing(false);
    setLoaded(false);
    setTemplateLoaded(false);
    setCollapsedCategories({});
    setForceFullCheck(false);
    mergedRef.current = false;
    userHasEditedRef.current = false;
  }, [traderId, dateParam]);

  useEffect(() => {
    if (mergedRef.current) return;
    if (checklistTemplateData === undefined) return;
    if (existingCheck === undefined) return;
    if (trader === undefined) return;
    if (fullCheckStatus === undefined) return;

    mergedRef.current = true;

    let resolvedItems: CheckItem[];

    if (existingCheck) {
      if (existingCheck.checkType === "full" && fullCheckStatus?.hasFullCheck) {
        setForceFullCheck(true);
      }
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
        if (draft.forceFullCheck === true) {
          setForceFullCheck(true);
        }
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

    const initExpanded: Record<string, boolean> = {};
    for (const cat of Object.keys(categoryGroups)) {
      initExpanded[cat] = !initialCollapsed[cat];
    }
    setExpandedSections(initExpanded);

    const initShowNote: Record<string, boolean> = {};
    for (const item of resolvedItems) {
      if ((item.notes && item.notes.length > 0) || item.response === "no") {
        initShowNote[item.checkId] = true;
      }
    }
    setShowNoteFor(initShowNote);

    setLoaded(true);
    setTemplateLoaded(true);
  }, [existingCheck, checklistTemplateData, trader, fullCheckStatus, loadDraft]);

  const saveMutation = useMutation({
    mutationFn: async (status: "draft" | "submitted") => {
      const body = isVisualCheck
        ? {
            checkItems: [],
            checkType: "visual" as const,
            visualCheckNotes,
            checkDate: dateParam,
            status,
            submittedBy: managerName,
          }
        : {
            checkItems,
            checkType: "full" as const,
            checkDate: dateParam,
            status,
            submittedBy: managerName,
          };
      const result = await submitOfflineFirst({
        kind: `trader-check:${status}`,
        url: `/api/markets/${marketId}/trader-checks/${traderId}`,
        method: "POST",
        marketId,
        jsonBody: body,
        description: `${status === "submitted" ? "Submit" : "Save draft"} ${isVisualCheck ? "visual" : "H&S"} check`,
        tempId: `tradercheck:${traderId}`,
      });
      if (!result.ok) throw new Error(result.error || "Failed to save");
      return result.data ?? body;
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
      const body: Record<string, string> = { status, resolvedBy: managerName };
      if (notes) {
        body.notes = notes;
      }
      const result = await submitOfflineFirst({
        kind: "issue:update",
        url: `/api/markets/${marketId}/issues/${issueId}`,
        method: "PATCH",
        marketId,
        jsonBody: body,
        description: `${status === "resolved" ? "Resolve" : "Escalate"} issue`,
      });
      if (!result.ok) throw new Error(result.error || "Failed to update issue");
      return result.data ?? body;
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
    if (field === "response" && value === "no") {
      setShowNoteFor((prev) => ({ ...prev, [checkId]: true }));
    }
  };

  const toggleCategoryApplies = (category: string, applies: boolean) => {
    if (applies) {
      setCollapsedCategories((prev) => ({ ...prev, [category]: false }));
      setExpandedSections((prev) => ({ ...prev, [category]: true }));
      setCheckItems((prev) =>
        prev.map((item) =>
          item.category === category && item.response === "na"
            ? { ...item, response: null }
            : item
        )
      );
    } else {
      setCollapsedCategories((prev) => ({ ...prev, [category]: true }));
      setExpandedSections((prev) => ({ ...prev, [category]: false }));
      setCheckItems((prev) =>
        prev.map((item) =>
          item.category === category
            ? { ...item, response: "na" as const }
            : item
        )
      );
    }
  };

  const toggleSection = (category: string) => {
    setExpandedSections((prev) => ({ ...prev, [category]: !(prev[category] ?? true) }));
  };

  const scrollToSection = useCallback((category: string) => {
    setExpandedSections((prev) => ({ ...prev, [category]: true }));
    requestAnimationFrame(() => {
      sectionRefs.current[category]?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const toggleNote = (checkId: string) => {
    setShowNoteFor((prev) => ({ ...prev, [checkId]: !prev[checkId] }));
  };

  const togglePhotoMenu = (itemId: string) => {
    setOpenPhotoMenu((prev) => (prev === itemId ? null : itemId));
  };

  // Local photo blobs queued for save (keyed by checkId -> [{id, blob, url}])
  const [pendingPhotos, setPendingPhotos] = useState<Record<string, { id: string; blob: Blob; previewUrl: string; fileName: string; type: string }[]>>({});

  const triggerPhotoInput = (itemId: string, source: "camera" | "gallery") => {
    setOpenPhotoMenu(null);
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    if (source === "camera") {
      input.setAttribute("capture", "environment");
    }
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const { putPhoto } = await import("@/lib/offline/db");
        const id = `tcphoto_${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        await putPhoto({
          id,
          blob: file,
          fileName: file.name || `${id}.jpg`,
          type: file.type || "image/jpeg",
          createdAt: Date.now(),
        });
        const previewUrl = URL.createObjectURL(file);
        setPendingPhotos((prev) => ({
          ...prev,
          [itemId]: [...(prev[itemId] || []), { id, blob: file, previewUrl, fileName: file.name || `${id}.jpg`, type: file.type || "image/jpeg" }],
        }));
        setCheckItems((prev) => prev.map((it) =>
          it.checkId === itemId ? { ...it, photoIds: [...(it.photoIds || []), id] } : it
        ));
        toast({ title: "Photo attached", description: "It will be saved with the check." });
      } catch (e) {
        toast({ title: "Couldn't attach photo", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
      }
    };
    input.click();
  };

  const removePendingPhoto = (itemId: string, photoId: string) => {
    setPendingPhotos((prev) => {
      const arr = (prev[itemId] || []).filter((p) => {
        if (p.id === photoId) {
          try { URL.revokeObjectURL(p.previewUrl); } catch { /* ignore */ }
          return false;
        }
        return true;
      });
      return { ...prev, [itemId]: arr };
    });
    setCheckItems((prev) => prev.map((it) =>
      it.checkId === itemId ? { ...it, photoIds: (it.photoIds || []).filter((p) => p !== photoId) } : it
    ));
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

  const getCategoryProgress = (category: string) => {
    const items = checkItems.filter((i) => i.category === category);
    const isNa = collapsedCategories[category] === true;
    if (isNa) return { answered: items.length, total: items.length, failed: 0, status: "na" as const };
    const answered = items.filter((i) => i.response !== null).length;
    const failed = items.filter((i) => i.response === "no").length;
    const status =
      answered === items.length && failed === 0
        ? ("complete" as const)
        : failed > 0
        ? ("failed" as const)
        : answered > 0
        ? ("in-progress" as const)
        : ("pending" as const);
    return { answered, total: items.length, failed, status };
  };

  const nonNaCategoryItems = checkItems.filter(
    (i) => !collapsedCategories[i.category]
  );
  const effectiveTotal = nonNaCategoryItems.length;
  const answeredCheckItems = nonNaCategoryItems.filter((i) => i.response !== null).length;
  const progressPercent =
    effectiveTotal > 0 ? Math.round((answeredCheckItems / effectiveTotal) * 100) : 100;

  const categoryShortNames: Record<string, string> = {
    General: "General",
    "Food Hygiene / Food Safety": "Hygiene",
    "High-Risk Food Traders": "High Risk",
    Gas: "Gas",
    "Electrical Equipment": "Electric",
    "Fire Fighting Equipment": "Fire",
    "Low-Risk Food Traders": "Low Risk",
    "Alcohol Traders": "Alcohol",
  };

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
            <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
              {isVisualCheck ? "Visual Check" : "Trader Check"}
              <OfflineStatusPill matcher={`tradercheck:${traderId}`} />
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

        {isFormLocked && isCurrentDay && isSubmitted && (
          <div className="flex justify-center">
            <Button
              variant="outline"
              onClick={() => setIsEditing(true)}
              data-testid="button-edit-checklist"
            >
              <Pencil className="h-4 w-4 mr-2" />
              Edit Checklist
            </Button>
          </div>
        )}

        {!isVisualCheck && (
          <div className="rounded-xl border bg-card p-4 space-y-3" data-testid="card-progress-overview">
            <div className="flex justify-between text-xs font-medium text-muted-foreground">
              <span>Overall Progress</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-border">
              <div
                className="h-full rounded-full transition-all bg-primary"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5" data-testid="grid-category-stats">
              {categories.map((category) => {
                const progress = getCategoryProgress(category);
                const shortName = categoryShortNames[category] || category.split(" ")[0];
                return (
                  <button
                    key={category}
                    data-testid={`category-tile-${category.toLowerCase().replace(/[\s\/]+/g, "-")}`}
                    onClick={() => scrollToSection(category)}
                    className="flex flex-col items-center justify-center p-1.5 rounded-lg border text-center relative cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor:
                        progress.status === "complete"
                          ? "hsl(var(--accent))"
                          : progress.status === "failed"
                          ? "hsl(var(--destructive) / 0.08)"
                          : progress.status === "in-progress"
                          ? "hsl(var(--accent))"
                          : progress.status === "na"
                          ? "hsl(var(--muted))"
                          : "hsl(var(--card))",
                      borderColor:
                        progress.status === "complete"
                          ? "hsl(var(--primary) / 0.25)"
                          : progress.status === "failed"
                          ? "hsl(var(--destructive) / 0.25)"
                          : progress.status === "in-progress"
                          ? "hsl(var(--secondary) / 0.4)"
                          : "hsl(var(--border))",
                    }}
                  >
                    {progress.failed > 0 && (
                      <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-destructive" />
                    )}
                    <span className="text-[9px] font-medium leading-tight line-clamp-1 mb-0.5 text-muted-foreground">
                      {shortName}
                    </span>
                    {progress.status === "na" ? (
                      <span className="text-[10px] font-semibold text-muted-foreground">N/A</span>
                    ) : progress.status === "complete" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <span
                        className="text-[10px] font-bold"
                        style={{
                          color:
                            progress.status === "failed"
                              ? "hsl(var(--destructive))"
                              : progress.status === "in-progress"
                              ? "hsl(var(--secondary))"
                              : "hsl(var(--muted-foreground))",
                        }}
                      >
                        {progress.answered}/{progress.total}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <CurrentIssuesSection
          issues={issues}
          onResolve={handleResolveIssue}
          onEscalate={handleEscalateIssue}
          isPending={issueActionMutation.isPending}
        />

        {hasPriorFullCheck && !isFormLocked && (
          <Card className="border-blue-200 bg-blue-50/40" data-testid="card-check-type-toggle">
            <CardContent className="py-3 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">Perform a full H&S check today</p>
                <p className="text-xs text-muted-foreground">
                  Default is a visual check. Switch on for a full audit (e.g. surprise H&S inspection).
                </p>
              </div>
              <Switch
                checked={forceFullCheck}
                onCheckedChange={setForceFullCheck}
                data-testid="switch-full-check"
              />
            </CardContent>
          </Card>
        )}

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

            {!isFormLocked ? (
              <div className="flex flex-col sm:flex-row gap-3 sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => saveMutation.mutate("draft")}
                  disabled={saveMutation.isPending || writeDisabled}
                  title={writeDisabled ? "Start the market to save drafts" : undefined}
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
                  disabled={saveMutation.isPending || !visualCheckConfirmed || writeDisabled}
                  title={writeDisabled ? "Start the market to submit checks" : undefined}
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
            {categories.map((category, catIdx) => {
              const items = checkItems.filter((item) => item.category === category);
              const isCategoryNa = collapsedCategories[category] === true;
              const isExpanded = expandedSections[category] ?? true;
              const progress = getCategoryProgress(category);
              const isComplete = progress.answered === progress.total;
              const categorySlug = category.toLowerCase().replace(/[\s\/]+/g, "-");

              return (
                <div
                  key={category}
                  ref={(el) => { sectionRefs.current[category] = el; }}
                  className={catIdx > 0 ? "mt-2" : ""}
                  data-testid={`card-category-${categorySlug}`}
                >
                  <button
                    className="flex items-center gap-2 w-full py-2"
                    onClick={() => toggleSection(category)}
                    data-testid={`button-toggle-section-${categorySlug}`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {isCategoryNa ? (
                        <MinusCircle className="w-4 h-4 shrink-0 text-muted-foreground" />
                      ) : isComplete && progress.failed === 0 ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" />
                      ) : progress.failed > 0 ? (
                        <AlertCircle className="w-4 h-4 shrink-0 text-destructive" />
                      ) : (
                        <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 border-2 border-border text-muted-foreground">
                          {progress.answered}
                        </span>
                      )}
                      <h2
                        className={`text-sm font-bold leading-tight truncate text-left ${
                          isCategoryNa ? "text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {category}
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold shrink-0 text-muted-foreground">
                      {progress.answered}/{progress.total}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
                    )}
                  </button>

                  {isExpanded && (
                    <>
                      {!isFormLocked && (
                        <div className="mb-3 flex items-center gap-3 pl-6">
                          <Label
                            htmlFor={`na-${categorySlug}`}
                            className="text-xs font-semibold cursor-pointer text-muted-foreground"
                          >
                            N/A
                          </Label>
                          <Switch
                            id={`na-${categorySlug}`}
                            checked={isCategoryNa}
                            onCheckedChange={(checked) =>
                              toggleCategoryApplies(category, !checked)
                            }
                            className="scale-90"
                            data-testid={`switch-na-${categorySlug}`}
                          />
                        </div>
                      )}

                      <div
                        className={`space-y-2 ${
                          isCategoryNa ? "opacity-40 pointer-events-none" : ""
                        }`}
                      >
                        {items.map((item) => {
                          const borderClass = getItemBorderClass(item.checkId);
                          const hasOpenIssue = openIssueCheckItemIds.has(item.checkId);
                          const shouldShowNote =
                            showNoteFor[item.checkId] ||
                            item.response === "no" ||
                            (item.notes && item.notes.length > 0);
                          const isPhotoMenuOpen = openPhotoMenu === item.checkId;

                          return (
                            <div
                              key={item.checkId}
                              className={`px-3 py-2.5 rounded-xl border bg-card shadow-sm ${borderClass}`}
                              data-testid={`check-item-${item.checkId}`}
                            >
                              <div className="mb-2 flex items-start gap-2">
                                <h3 className="text-[13px] font-bold leading-snug flex-1">
                                  {item.label}
                                </h3>
                                {hasOpenIssue && (
                                  <Badge
                                    variant="secondary"
                                    className={
                                      issues.find(
                                        (i) =>
                                          i.checkItemId === item.checkId &&
                                          i.status === "escalated"
                                      )
                                        ? "bg-red-100 text-red-700 hover:bg-red-100 shrink-0 text-[10px]"
                                        : "bg-amber-100 text-amber-800 hover:bg-amber-100 shrink-0 text-[10px]"
                                    }
                                    data-testid={`badge-item-issue-${item.checkId}`}
                                  >
                                    {issues.find(
                                      (i) =>
                                        i.checkItemId === item.checkId &&
                                        i.status === "escalated"
                                    )
                                      ? "Escalated"
                                      : "Open Issue"}
                                  </Badge>
                                )}
                              </div>

                              <div className="flex gap-1.5 h-9 mb-2">
                                <button
                                  type="button"
                                  data-testid={`button-yes-${item.checkId}`}
                                  onClick={() => updateItem(item.checkId, "response", "yes")}
                                  disabled={isFormLocked}
                                  className={`flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1 ${
                                    isFormLocked ? "opacity-70" : ""
                                  }`}
                                  style={
                                    item.response === "yes"
                                      ? {
                                          backgroundColor: "hsl(var(--primary))",
                                          color: "hsl(var(--primary-foreground))",
                                          boxShadow: "0 2px 4px -1px hsl(var(--primary) / 0.2)",
                                        }
                                      : {
                                          backgroundColor: "hsl(var(--muted))",
                                          color: "hsl(var(--muted-foreground))",
                                        }
                                  }
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Yes
                                </button>

                                <button
                                  type="button"
                                  data-testid={`button-no-${item.checkId}`}
                                  onClick={() => updateItem(item.checkId, "response", "no")}
                                  disabled={isFormLocked}
                                  className={`flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1 ${
                                    isFormLocked ? "opacity-70" : ""
                                  }`}
                                  style={
                                    item.response === "no"
                                      ? {
                                          backgroundColor: "hsl(var(--destructive))",
                                          color: "hsl(var(--destructive-foreground))",
                                          boxShadow:
                                            "0 2px 4px -1px hsl(var(--destructive) / 0.2)",
                                        }
                                      : {
                                          backgroundColor: "hsl(var(--muted))",
                                          color: "hsl(var(--muted-foreground))",
                                        }
                                  }
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  No
                                </button>

                                <button
                                  type="button"
                                  data-testid={`button-na-${item.checkId}`}
                                  onClick={() => updateItem(item.checkId, "response", "na")}
                                  disabled={isFormLocked}
                                  className={`flex-1 rounded-xl font-bold text-xs transition-all duration-200 flex items-center justify-center gap-1 ${
                                    isFormLocked ? "opacity-70" : ""
                                  }`}
                                  style={
                                    item.response === "na"
                                      ? {
                                          backgroundColor: "hsl(var(--primary))",
                                          color: "hsl(var(--primary-foreground))",
                                          boxShadow: "0 2px 4px -1px hsl(var(--primary) / 0.2)",
                                        }
                                      : {
                                          backgroundColor: "hsl(var(--muted))",
                                          color: "hsl(var(--muted-foreground))",
                                        }
                                  }
                                >
                                  <MinusCircle className="w-3.5 h-3.5" />
                                  N/A
                                </button>
                              </div>

                              {shouldShowNote ? (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <Textarea
                                    data-testid={`textarea-notes-${item.checkId}`}
                                    placeholder="Add details about the issue..."
                                    className="min-h-[60px] resize-none rounded-lg text-sm p-3 text-[16px] sm:text-sm"
                                    value={item.notes}
                                    onChange={(e) =>
                                      updateItem(item.checkId, "notes", e.target.value)
                                    }
                                    disabled={isFormLocked}
                                  />
                                  {!isFormLocked && (
                                    <div className="flex gap-2 relative">
                                      <Button
                                        data-testid={`button-add-photo-${item.checkId}`}
                                        variant="outline"
                                        size="sm"
                                        className="h-7 rounded-lg font-semibold text-xs"
                                        onClick={() => togglePhotoMenu(item.checkId)}
                                      >
                                        <ImageIcon className="w-3.5 h-3.5 mr-1.5" />
                                        Add Photo
                                      </Button>
                                      {isPhotoMenuOpen && (
                                        <div className="absolute left-0 top-9 z-50 rounded-lg shadow-lg border p-1 bg-popover animate-in fade-in slide-in-from-top-2 duration-150 min-w-[180px]">
                                          <button
                                            data-testid={`button-take-photo-${item.checkId}`}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left hover:bg-accent"
                                            onClick={() => triggerPhotoInput(item.checkId, "camera")}
                                          >
                                            <Camera className="w-3.5 h-3.5 text-primary" />
                                            Take Photo
                                          </button>
                                          <button
                                            data-testid={`button-upload-photo-${item.checkId}`}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left hover:bg-accent"
                                            onClick={() => triggerPhotoInput(item.checkId, "gallery")}
                                          >
                                            <ImageIcon className="w-3.5 h-3.5 text-secondary" />
                                            Upload from Gallery
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  {(pendingPhotos[item.checkId]?.length || 0) > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-2" data-testid={`photo-list-${item.checkId}`}>
                                      {pendingPhotos[item.checkId].map((p) => (
                                        <div key={p.id} className="relative w-16 h-16 rounded-md overflow-hidden border bg-slate-50">
                                          <img src={p.previewUrl} alt="attached" className="w-full h-full object-cover" data-testid={`img-photo-${p.id}`} />
                                          {!isFormLocked && (
                                            <button
                                              type="button"
                                              data-testid={`button-remove-photo-${p.id}`}
                                              onClick={() => removePendingPhoto(item.checkId, p.id)}
                                              className="absolute top-0 right-0 bg-black/60 text-white text-[10px] px-1 rounded-bl"
                                            >
                                              ×
                                            </button>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : !isFormLocked ? (
                                <button
                                  data-testid={`button-toggle-note-${item.checkId}`}
                                  onClick={() => toggleNote(item.checkId)}
                                  className="font-semibold text-xs flex items-center gap-1.5 py-0.5 px-0.5 transition-colors text-muted-foreground"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Add note or photo
                                </button>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            <IssueHistorySection issues={issues} />

            {!isFormLocked ? (
              <div className="flex flex-col sm:flex-row gap-3 sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleSaveDraft()}
                  disabled={saveMutation.isPending || writeDisabled}
                  title={writeDisabled ? "Start the market to save drafts" : undefined}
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
                  disabled={saveMutation.isPending || writeDisabled}
                  title={writeDisabled ? "Start the market to submit checks" : undefined}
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

export default function TraderCheckForm() {
  return (
    <ChecklistErrorBoundary storageType="local" storageKeyPrefix="hs-check-draft-">
      <TraderCheckFormInner />
    </ChecklistErrorBoundary>
  );
}
