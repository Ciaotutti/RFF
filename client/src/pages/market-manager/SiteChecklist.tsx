import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams } from "wouter";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useMarketStartStatus } from "@/hooks/useMarketStartStatus";
import { useMarketStartGate } from "@/hooks/useMarketStartGate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Save,
  Shield,
  Zap,
  Droplets,
  Car,
  Users,
  Trash2,
  FileText,
  Send,
  Moon,
  Package,
  ClipboardList,
  Lock,
  ChevronDown,
  Sun,
  Loader2,
  XCircle,
  ThumbsUp,
  ThumbsDown,
  Bomb,
  Eye,
  Wrench,
  LogIn,
  LogOut,
  HardHat
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useChecklistPersistence } from "@/hooks/usePersistedChecklistState";
import { submitOfflineFirst } from "@/lib/offline/submit";
import OfflineStatusPill from "@/components/OfflineStatusPill";
import { ChecklistErrorBoundary } from "@/components/ChecklistErrorBoundary";
import type { Market, MarketChecklist, BombCheck } from "@shared/schema";
import {
  DEFAULT_OPENING_TEMPLATE,
  DEFAULT_CLOSING_TEMPLATE,
  DEFAULT_PACKDOWN_TEMPLATE,
} from "@shared/site-checks-defaults";
import { format, parseISO, eachDayOfInterval, isSameDay } from "date-fns";

interface CheckItem {
  id: string;
  label: string;
  category: string;
  icon: React.ElementType;
  requiresNote?: boolean;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Access: Shield,
  Utilities: Zap,
  Facilities: Droplets,
  Site: FileText,
  Safety: AlertTriangle,
  Traders: Users,
  Security: Lock,
  Admin: ClipboardList,
  "Sign In & Handover": LogIn,
  "Stall & Site Inspection": Eye,
  "Back of House & Equipment": Wrench,
  "Safety & Security": Shield,
  "Trader Departure": Users,
  "Equipment & Safety": Wrench,
  "Handover & Sign Out": LogOut,
  "Permits & Access": Lock,
  "Equipment & Pack Down": Wrench,
  "Site Clearance": Eye,
  "Site Specific – King's Cross": HardHat,
  General: ClipboardList,
};

function templateToCheckItems(
  template: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[]
): CheckItem[] {
  return template.flatMap((cat) =>
    cat.items.map((item) => ({
      id: item.id,
      label: item.label,
      category: cat.category,
      icon: CATEGORY_ICONS[cat.category] || ClipboardList,
      requiresNote: item.requiresNote,
    }))
  );
}

type ItemStatus = "yes" | "no" | "unchecked";

interface SavedChecklistData {
  checkedItems: string[];
  itemStatuses: Record<string, ItemStatus>;
  notes: Record<string, string>;
  generalNotes: string;
}

function parseChecklistItems(items: string | null): SavedChecklistData {
  if (!items) return { checkedItems: [], itemStatuses: {}, notes: {}, generalNotes: "" };
  try {
    const parsed = JSON.parse(items);
    const statuses: Record<string, ItemStatus> = parsed.itemStatuses || {};
    if (parsed.checkedItems && !parsed.itemStatuses) {
      for (const id of parsed.checkedItems) {
        statuses[id] = "yes";
      }
    }
    return {
      checkedItems: parsed.checkedItems || [],
      itemStatuses: statuses,
      notes: parsed.notes || {},
      generalNotes: parsed.generalNotes || "",
    };
  } catch {
    return { checkedItems: [], itemStatuses: {}, notes: {}, generalNotes: "" };
  }
}

function ChecklistSection({
  title,
  description,
  checkItems,
  itemStatuses,
  onToggle,
  notes,
  onNoteChange,
  generalNotes,
  onGeneralNotesChange,
  onSaveDraft,
  onSubmit,
  submitLabel,
  colorScheme,
  summaryContent,
  icon: SectionIcon,
  isSubmitted,
  isSaving,
  isReadOnly = false,
  requireNotesForNo = false,
}: {
  title: string;
  description: string;
  checkItems: CheckItem[];
  itemStatuses: Record<string, ItemStatus>;
  onToggle: (id: string, status: ItemStatus) => void;
  notes: Record<string, string>;
  onNoteChange: (id: string, note: string) => void;
  generalNotes: string;
  onGeneralNotesChange: (value: string) => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
  submitLabel: string;
  colorScheme: {
    gradient: string;
    hoverGradient: string;
    checkedBorder: string;
    checkedBg: string;
    checkedText: string;
    checkedIcon: string;
    progressTextColor: string;
    progressSubColor: string;
  };
  summaryContent?: React.ReactNode;
  icon: React.ElementType;
  isSubmitted: boolean;
  isSaving: boolean;
  isReadOnly?: boolean;
  requireNotesForNo?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const respondedCount = checkItems.filter(item => itemStatuses[item.id] === "yes" || itemStatuses[item.id] === "no").length;
  const yesCount = checkItems.filter(item => itemStatuses[item.id] === "yes").length;
  const noCount = checkItems.filter(item => itemStatuses[item.id] === "no").length;
  const progress = Math.round((respondedCount / checkItems.length) * 100);
  const allResponded = respondedCount === checkItems.length;
  const allNoItemsHaveNotes = !requireNotesForNo || checkItems.every(item => {
    if (itemStatuses[item.id] !== "no") return true;
    return (notes[item.id] || "").trim().length > 0;
  });
  const canSubmit = allResponded && allNoItemsHaveNotes;
  const categories = Array.from(new Set(checkItems.map(item => item.category)));

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur overflow-hidden">
        <CollapsibleTrigger asChild>
          <div className={`cursor-pointer ${colorScheme.gradient} p-6 transition-all duration-200 hover:opacity-95`} data-testid={`trigger-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-white min-w-0 flex-1">
                <SectionIcon className="h-8 w-8 text-white/80 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-xl font-bold">{title}</h2>
                    <Badge
                      variant={isSubmitted ? "default" : allResponded ? "default" : "secondary"}
                      className={isSubmitted 
                        ? "bg-white/30 text-white border-0" 
                        : "bg-white/20 text-white border-0"}
                    >
                      {isSubmitted ? (
                        <><CheckCircle2 className="h-3 w-3 mr-1" /> Submitted</>
                      ) : allResponded ? (
                        <><CheckCircle2 className="h-3 w-3 mr-1" /> Complete</>
                      ) : (
                        <><Clock className="h-3 w-3 mr-1" /> {respondedCount}/{checkItems.length}</>
                      )}
                    </Badge>
                    {(isSubmitted || noCount > 0) && noCount > 0 && (
                      <Badge className="bg-amber-500/80 text-white border-0">
                        <XCircle className="h-3 w-3 mr-1" /> {noCount} flagged
                      </Badge>
                    )}
                  </div>
                  <p className={`text-sm mt-1 truncate ${colorScheme.progressSubColor}`}>
                    {isSubmitted ? `Submitted — ${yesCount} confirmed, ${noCount} flagged` : description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {isSubmitted && (
                  <div className="hidden sm:flex items-center gap-2 bg-white/20 rounded-full px-3 py-1">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                    <span className="text-white text-sm font-medium">Done</span>
                  </div>
                )}
                {!isSubmitted && (
                  <div className="hidden sm:block w-32">
                    <Progress value={progress} className="h-2 bg-white/20" />
                    <p className="text-right text-white/80 text-xs mt-1">{progress}%</p>
                  </div>
                )}
                <ChevronDown className={`h-5 w-5 text-white transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-6 space-y-6">
            {isSubmitted && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <p className="text-sm text-emerald-700 font-medium">
                  These checks have been completed and submitted — {yesCount} confirmed, {noCount} flagged.
                </p>
              </div>
            )}

            {summaryContent}

            <div className="grid lg:grid-cols-2 gap-6">
              {categories.map((category) => {
                const categoryItems = checkItems.filter(i => i.category === category);
                const categoryResponded = categoryItems.filter(i => itemStatuses[i.id] === "yes" || itemStatuses[i.id] === "no").length;
                return (
                  <Card key={category} className="border shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        {category}
                        <Badge variant="secondary" className="ml-auto">
                          {categoryResponded}/{categoryItems.length}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {categoryItems.map((item) => {
                        const status = itemStatuses[item.id] || "unchecked";
                        const isNo = status === "no";
                        const isYes = status === "yes";
                        const needsNote = requireNotesForNo && isNo && !(notes[item.id] || "").trim();

                        let rowClasses = "border-slate-100 bg-white";
                        if (isYes) {
                          rowClasses = isSubmitted
                            ? "border-emerald-200 bg-emerald-50"
                            : `${colorScheme.checkedBorder} ${colorScheme.checkedBg}`;
                        } else if (isNo) {
                          rowClasses = "border-amber-300 bg-amber-50";
                        }

                        return (
                          <div 
                            key={item.id}
                            className={`p-4 rounded-xl border-2 transition-all duration-200 ${rowClasses} ${isSubmitted ? 'opacity-90' : ''}`}
                            data-testid={`check-item-${item.id}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 font-medium text-slate-700 mb-3">
                                  <item.icon className={`h-4 w-4 ${
                                    isYes ? (isSubmitted ? "text-emerald-500" : colorScheme.checkedIcon)
                                    : isNo ? "text-amber-500"
                                    : "text-slate-400"
                                  }`} />
                                  <span className={
                                    isYes ? (isSubmitted ? "text-emerald-700" : colorScheme.checkedText)
                                    : isNo ? "text-amber-700"
                                    : "text-slate-700"
                                  }>
                                    {item.label}
                                  </span>
                                </div>

                                {!isSubmitted && !isReadOnly && (
                                  <div className="flex gap-2 mb-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant={isYes ? "default" : "outline"}
                                      className={`gap-1.5 ${isYes ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300"}`}
                                      onClick={() => onToggle(item.id, isYes ? "unchecked" : "yes")}
                                      data-testid={`toggle-yes-${item.id}`}
                                    >
                                      <ThumbsUp className="h-3.5 w-3.5" />
                                      Yes
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant={isNo ? "default" : "outline"}
                                      className={`gap-1.5 ${isNo ? "bg-amber-600 hover:bg-amber-700 text-white" : "hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300"}`}
                                      onClick={() => onToggle(item.id, isNo ? "unchecked" : "no")}
                                      data-testid={`toggle-no-${item.id}`}
                                    >
                                      <ThumbsDown className="h-3.5 w-3.5" />
                                      No
                                    </Button>
                                  </div>
                                )}

                                {(isSubmitted || isReadOnly) && (
                                  <div className="mb-2">
                                    {isYes && (
                                      <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                                        <CheckCircle2 className="h-3 w-3 mr-1" /> Confirmed
                                      </Badge>
                                    )}
                                    {isNo && (
                                      <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                                        <XCircle className="h-3 w-3 mr-1" /> Flagged
                                      </Badge>
                                    )}
                                  </div>
                                )}

                                {isNo && !isSubmitted && !isReadOnly && (
                                  <div className="mt-2">
                                    <Textarea
                                      placeholder={requireNotesForNo ? "Please explain why this item could not be completed (required)..." : "Add a note (optional)..."}
                                      value={notes[item.id] || ""}
                                      onChange={(e) => onNoteChange(item.id, e.target.value)}
                                      className={`text-sm min-h-[60px] resize-none ${needsNote ? "border-amber-400 focus:border-amber-500" : ""}`}
                                      data-testid={`textarea-${item.id}`}
                                    />
                                    {needsNote && (
                                      <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                                        <AlertTriangle className="h-3 w-3" />
                                        A note is required when flagging an item as No
                                      </p>
                                    )}
                                  </div>
                                )}

                                {isNo && (isSubmitted || isReadOnly) && notes[item.id] && (
                                  <div className="mt-2 p-3 rounded-lg bg-amber-100/50 border border-amber-200">
                                    <p className="text-sm text-amber-800">
                                      <span className="font-medium">Note:</span> {notes[item.id]}
                                    </p>
                                  </div>
                                )}

                                {isYes && notes[item.id] && (isSubmitted || isReadOnly) && (
                                  <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
                                    <p className="text-sm text-slate-600">
                                      <span className="font-medium">Note:</span> {notes[item.id]}
                                    </p>
                                  </div>
                                )}

                                {isYes && !isSubmitted && !isReadOnly && (item.requiresNote || notes[item.id]) && (
                                  <div className="mt-2">
                                    <Textarea
                                      placeholder="Add a comment..."
                                      value={notes[item.id] || ""}
                                      onChange={(e) => onNoteChange(item.id, e.target.value)}
                                      className="text-sm min-h-[40px] resize-none"
                                      data-testid={`textarea-${item.id}`}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card className="border shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">
                  {title === "Opening Checks" ? "Additional Notes" : title === "Pack Down Checks" ? "Pack Down Notes" : "End of Day Notes"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder={title === "Opening Checks" 
                    ? "Any additional observations or notes for today's opening..." 
                    : title === "Pack Down Checks"
                    ? "Any notes about the pack down, equipment issues, or items left behind..."
                    : "Any additional observations, issues to follow up, or notes for tomorrow..."}
                  value={generalNotes}
                  onChange={(e) => onGeneralNotesChange(e.target.value)}
                  disabled={isSubmitted || isReadOnly}
                  className="min-h-[120px]"
                  data-testid={`textarea-general-notes-${title.toLowerCase().replace(/\s+/g, '-')}`}
                />
              </CardContent>
            </Card>

            {!isSubmitted && !isReadOnly && (
              <div className="flex flex-col sm:flex-row gap-4 justify-end">
                <Button 
                  variant="outline" 
                  className="gap-2" 
                  onClick={onSaveDraft} 
                  disabled={isSaving}
                  data-testid={`button-save-draft-${title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Draft
                </Button>
                <Button 
                  className={`gap-2 ${colorScheme.gradient} ${colorScheme.hoverGradient}`}
                  disabled={!canSubmit || isSaving}
                  onClick={onSubmit}
                  data-testid={`button-submit-${title.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitLabel}
                </Button>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

function SiteChecklistInner() {
  const { marketId } = useParams<{ marketId: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const { isStarted: marketStartedRemote } = useMarketStartStatus(marketId);
  const { isStarted: marketStartedGate } = useMarketStartGate();
  const marketStarted = marketStartedRemote || marketStartedGate;

  const [selectedDay, setSelectedDay] = useState<string>("");
  const [selectedDayInitialized, setSelectedDayInitialized] = useState(false);

  const [openingStatuses, setOpeningStatuses] = useState<Record<string, ItemStatus>>({});
  const [openingNotes, setOpeningNotes] = useState<Record<string, string>>({});
  const [openingGeneralNotes, setOpeningGeneralNotes] = useState("");
  const [openingChecklistId, setOpeningChecklistId] = useState<string | null>(null);
  const [openingSubmitted, setOpeningSubmitted] = useState(false);

  const [closingStatuses, setClosingStatuses] = useState<Record<string, ItemStatus>>({});
  const [closingNotes, setClosingNotes] = useState<Record<string, string>>({});
  const [closingGeneralNotes, setClosingGeneralNotes] = useState("");
  const [closingChecklistId, setClosingChecklistId] = useState<string | null>(null);
  const [closingSubmitted, setClosingSubmitted] = useState(false);

  const [packdownStatuses, setPackdownStatuses] = useState<Record<string, ItemStatus>>({});
  const [packdownNotes, setPackdownNotes] = useState<Record<string, string>>({});
  const [packdownGeneralNotes, setPackdownGeneralNotes] = useState("");
  const [packdownChecklistId, setPackdownChecklistId] = useState<string | null>(null);
  const [packdownSubmitted, setPackdownSubmitted] = useState(false);

  const [openingCheckItems, setOpeningCheckItems] = useState<CheckItem[]>(() => templateToCheckItems(DEFAULT_OPENING_TEMPLATE));
  const [closingCheckItems, setClosingCheckItems] = useState<CheckItem[]>(() => templateToCheckItems(DEFAULT_CLOSING_TEMPLATE));
  const [packdownCheckItems, setPackdownCheckItems] = useState<CheckItem[]>(() => templateToCheckItems(DEFAULT_PACKDOWN_TEMPLATE));

  const [bombChecksList, setBombChecksList] = useState<BombCheck[]>([]);
  const [bombCheckNote, setBombCheckNote] = useState("");
  const pendingBombChecksRef = useRef<Set<string>>(new Set());

  const [market, setMarket] = useState<Market | null>(null);
  const [summaryData, setSummaryData] = useState({
    tradersAttended: 0,
    incidentsCount: 0
  });
  const [isSavingOpening, setIsSavingOpening] = useState(false);
  const [isSavingClosing, setIsSavingClosing] = useState(false);
  const [isSavingPackdown, setIsSavingPackdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const isHydratingDayDataRef = useRef(true);
  const hydrationCycleRef = useRef(0);

  const {
    getPersistedChecklist,
    persistChecklist,
    clearPersistedChecklist,
    getPersistedBombCheckNote,
    persistBombCheckNote,
    clearPersistedBombCheckNote,
  } = useChecklistPersistence(marketId, selectedDay);

  const marketDays = useMemo(() => {
    if (!market?.date) return [];
    const startDate = parseISO(market.date);
    const endDate = market.endDate ? parseISO(market.endDate) : startDate;
    if (isSameDay(startDate, endDate)) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [market]);

  const isMultiDay = marketDays.length > 1;

  const isFinalDay = useMemo(() => {
    if (marketDays.length === 0) return true;
    const lastDay = format(marketDays[marketDays.length - 1], "yyyy-MM-dd");
    return selectedDay === lastDay;
  }, [marketDays, selectedDay]);

  const isCurrentDay = useMemo(() => {
    if (!selectedDay) return false;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    return selectedDay === today;
  }, [selectedDay]);

  useEffect(() => {
    if (!marketId) return;

    const loadMarket = async () => {
      setLoading(true);
      try {
        const marketRes = await fetch(`/api/markets/${marketId}`);
        if (marketRes.ok) {
          const marketData: Market = await marketRes.json();
          setMarket(marketData);

          if (!selectedDayInitialized) {
            const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
            const startDate = marketData.date;
            const endDate = marketData.endDate || marketData.date;
            if (today >= startDate && today <= endDate) {
              setSelectedDay(today);
            } else {
              setSelectedDay(startDate);
            }
            setSelectedDayInitialized(true);
          }
        }
      } catch (error) {
        console.error("Error loading market:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMarket();
  }, [marketId]);

  useEffect(() => {
    if (!marketId || !selectedDay || !market) return;

    isHydratingDayDataRef.current = true;
    const cycleId = ++hydrationCycleRef.current;
    const controller = new AbortController();
    const signal = controller.signal;
    let didTimeout = false;
    const timeoutId = setTimeout(() => { didTimeout = true; controller.abort(); }, 15000);

    const loadDayData = async () => {
      try {
        const marketCategoryId = market?.categoryId || undefined;

        const [checklistsRes, summaryRes, templateRes] = await Promise.all([
          fetch(`/api/markets/${marketId}/checklists?date=${selectedDay}`, { signal }),
          fetch(`/api/markets/${marketId}/checklist-summary?date=${selectedDay}`, { signal }),
          fetch(`/api/site-checks-template`, { signal }),
        ]);

        const bombChecksRes = await fetch(`/api/markets/${marketId}/bomb-checks?date=${selectedDay}`, { signal });

        if (templateRes.ok) {
          const tmpl = await templateRes.json();

          if (tmpl.openingTemplate) {
            setOpeningCheckItems(templateToCheckItems(tmpl.openingTemplate));
          }
          if (tmpl.closingTemplate) {
            setClosingCheckItems(templateToCheckItems(tmpl.closingTemplate));
          }
          if (tmpl.packdownTemplate) {
            setPackdownCheckItems(templateToCheckItems(tmpl.packdownTemplate));
          }

          if (marketCategoryId) {
            const catTemplateRes = await fetch(`/api/site-checks-template?categoryId=${marketCategoryId}`, { signal });
            if (catTemplateRes.ok) {
              const catTmpl = await catTemplateRes.json();
              if (catTmpl.openingTemplate) {
                setOpeningCheckItems(templateToCheckItems(catTmpl.openingTemplate));
              }
              if (catTmpl.closingTemplate) {
                setClosingCheckItems(templateToCheckItems(catTmpl.closingTemplate));
              }
              if (catTmpl.packdownTemplate) {
                setPackdownCheckItems(templateToCheckItems(catTmpl.packdownTemplate));
              }
            }
          }
        }

        if (summaryRes.ok) {
          const data = await summaryRes.json();
          if (data) {
            setSummaryData({
              tradersAttended: data.tradersAttended || 0,
              incidentsCount: data.incidentsCount || 0
            });
          }
        }

        setOpeningChecklistId(null);
        setOpeningSubmitted(false);
        setOpeningStatuses({});
        setOpeningNotes({});
        setOpeningGeneralNotes("");
        setClosingChecklistId(null);
        setClosingSubmitted(false);
        setClosingStatuses({});
        setClosingNotes({});
        setClosingGeneralNotes("");
        setPackdownChecklistId(null);
        setPackdownSubmitted(false);
        setPackdownStatuses({});
        setPackdownNotes({});
        setPackdownGeneralNotes("");
        setBombCheckNote("");

        let hasServerOpening = false;
        let hasServerClosing = false;
        let hasServerPackdown = false;

        if (checklistsRes.ok) {
          const checklists: MarketChecklist[] = await checklistsRes.json();

          const opening = checklists.find(c => c.type === "opening");
          if (opening) {
            hasServerOpening = true;
            setOpeningChecklistId(opening.id);
            setOpeningSubmitted(!!opening.completedAt);
            const saved = parseChecklistItems(opening.items);
            setOpeningStatuses(saved.itemStatuses);
            setOpeningNotes(saved.notes);
            setOpeningGeneralNotes(saved.generalNotes);
            clearPersistedChecklist("opening");
          }

          const closing = checklists.find(c => c.type === "closing");
          if (closing) {
            hasServerClosing = true;
            setClosingChecklistId(closing.id);
            setClosingSubmitted(!!closing.completedAt);
            const saved = parseChecklistItems(closing.items);
            setClosingStatuses(saved.itemStatuses);
            setClosingNotes(saved.notes);
            setClosingGeneralNotes(saved.generalNotes);
            clearPersistedChecklist("closing");
          }

          const packdown = checklists.find(c => c.type === "packdown");
          if (packdown) {
            hasServerPackdown = true;
            setPackdownChecklistId(packdown.id);
            setPackdownSubmitted(!!packdown.completedAt);
            const saved = parseChecklistItems(packdown.items);
            setPackdownStatuses(saved.itemStatuses);
            setPackdownNotes(saved.notes);
            setPackdownGeneralNotes(saved.generalNotes);
            clearPersistedChecklist("packdown");
          }
        }

        if (!hasServerOpening) {
          const persisted = getPersistedChecklist("opening");
          if (persisted) {
            setOpeningStatuses(persisted.statuses);
            setOpeningNotes(persisted.notes);
            setOpeningGeneralNotes(persisted.generalNotes);
          }
        }

        if (!hasServerClosing) {
          const persisted = getPersistedChecklist("closing");
          if (persisted) {
            setClosingStatuses(persisted.statuses);
            setClosingNotes(persisted.notes);
            setClosingGeneralNotes(persisted.generalNotes);
          }
        }

        if (!hasServerPackdown) {
          const persisted = getPersistedChecklist("packdown");
          if (persisted) {
            setPackdownStatuses(persisted.statuses);
            setPackdownNotes(persisted.notes);
            setPackdownGeneralNotes(persisted.generalNotes);
          }
        }

        if (bombChecksRes.ok) {
          const checks: BombCheck[] = await bombChecksRes.json();
          setBombChecksList(checks);
        }

        const persistedBombNote = getPersistedBombCheckNote();
        if (persistedBombNote !== null) {
          setBombCheckNote(persistedBombNote);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          if (didTimeout) {
            toast({
              title: "Request timed out",
              description: "Loading checklist data took too long. Please check your connection and try again.",
              variant: "destructive",
            });
          }
        } else {
          console.error("Error loading day data:", error);
          toast({
            title: "Error loading data",
            description: "Failed to load checklist data. Please try refreshing the page.",
            variant: "destructive",
          });
        }
      } finally {
        clearTimeout(timeoutId);
      }
    };

    loadDayData().finally(() => {
      if (hydrationCycleRef.current !== cycleId) return;
      requestAnimationFrame(() => {
        if (hydrationCycleRef.current === cycleId) {
          isHydratingDayDataRef.current = false;
        }
      });
    });

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [marketId, selectedDay, market, getPersistedChecklist, getPersistedBombCheckNote, clearPersistedChecklist, toast]);

  useEffect(() => {
    if (!marketId || !selectedDay || loading || isHydratingDayDataRef.current || openingSubmitted) return;
    const hasData = Object.keys(openingStatuses).length > 0 || Object.keys(openingNotes).length > 0 || openingGeneralNotes.trim().length > 0;
    if (hasData) {
      persistChecklist("opening", openingStatuses, openingNotes, openingGeneralNotes);
    } else {
      clearPersistedChecklist("opening");
    }
  }, [openingStatuses, openingNotes, openingGeneralNotes, marketId, selectedDay, loading, openingSubmitted, persistChecklist, clearPersistedChecklist]);

  useEffect(() => {
    if (!marketId || !selectedDay || loading || isHydratingDayDataRef.current || closingSubmitted) return;
    const hasData = Object.keys(closingStatuses).length > 0 || Object.keys(closingNotes).length > 0 || closingGeneralNotes.trim().length > 0;
    if (hasData) {
      persistChecklist("closing", closingStatuses, closingNotes, closingGeneralNotes);
    } else {
      clearPersistedChecklist("closing");
    }
  }, [closingStatuses, closingNotes, closingGeneralNotes, marketId, selectedDay, loading, closingSubmitted, persistChecklist, clearPersistedChecklist]);

  useEffect(() => {
    if (!marketId || !selectedDay || loading || isHydratingDayDataRef.current || packdownSubmitted) return;
    const hasData = Object.keys(packdownStatuses).length > 0 || Object.keys(packdownNotes).length > 0 || packdownGeneralNotes.trim().length > 0;
    if (hasData) {
      persistChecklist("packdown", packdownStatuses, packdownNotes, packdownGeneralNotes);
    } else {
      clearPersistedChecklist("packdown");
    }
  }, [packdownStatuses, packdownNotes, packdownGeneralNotes, marketId, selectedDay, loading, packdownSubmitted, persistChecklist, clearPersistedChecklist]);

  useEffect(() => {
    if (!marketId || !selectedDay || loading || isHydratingDayDataRef.current) return;
    persistBombCheckNote(bombCheckNote);
  }, [bombCheckNote, marketId, selectedDay, loading, persistBombCheckNote]);

  const saveChecklist = useCallback(async (
    type: "opening" | "closing" | "packdown",
    existingId: string | null,
    statuses: Record<string, ItemStatus>,
    notes: Record<string, string>,
    generalNotes: string,
    submit: boolean,
  ) => {
    if (!marketId) return null;
    const setIsSaving = type === "opening" ? setIsSavingOpening : type === "closing" ? setIsSavingClosing : setIsSavingPackdown;
    setIsSaving(true);

    const saveController = new AbortController();
    const saveTimeout = setTimeout(() => saveController.abort(), 15000);

    const checkedItems = Object.entries(statuses)
      .filter(([, s]) => s === "yes")
      .map(([id]) => id);

    const itemsData: SavedChecklistData = {
      checkedItems,
      itemStatuses: statuses,
      notes,
      generalNotes,
    };

    const payload: Record<string, string> = {
      type,
      items: JSON.stringify(itemsData),
      marketId,
      checkDate: selectedDay || new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }),
    };

    if (submit) {
      payload.completedAt = new Date().toISOString();
      payload.completedBy = user?.name || user?.email || "Market Manager";
    }

    try {
      let result;
      let returnedId: string;
      const correlationId = `checklist:${marketId}:${selectedDay}:${type}`;
      if (existingId) {
        result = await submitOfflineFirst({
          kind: `checklist:${type}:update`,
          url: `/api/checklists/${existingId}`,
          method: "PATCH",
          marketId,
          jsonBody: payload,
          description: `${submit ? 'Submit' : 'Save draft'} ${type} checklist`,
          tempId: correlationId,
        });
        returnedId = existingId;
      } else {
        // Use the stable correlation id as both the optimistic local id and
        // the outbox tempId. Subsequent PATCHes target /api/checklists/<correlationId>;
        // once the create syncs, the outbox URL-rewrites that segment to the
        // server id.
        result = await submitOfflineFirst({
          kind: `checklist:${type}:create`,
          url: `/api/markets/${marketId}/checklists`,
          method: "POST",
          marketId,
          jsonBody: payload,
          description: `${submit ? 'Submit' : 'Save draft'} ${type} checklist`,
          tempId: correlationId,
        });
        // If the request actually went through online, prefer the server id.
        const serverId = (result.data && typeof result.data === 'object' && 'id' in (result.data as Record<string, unknown>))
          ? String((result.data as Record<string, unknown>).id)
          : null;
        returnedId = serverId ?? correlationId;
      }
      clearTimeout(saveTimeout);
      if (!result.ok) throw new Error(result.error || "Failed to save checklist");
      return (result.data ?? { id: returnedId, ...payload }) as MarketChecklist;
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") {
        toast({
          title: "Request timed out",
          description: "Saving took too long. Please check your connection and try again.",
          variant: "destructive",
        });
      } else {
        console.error("Error saving checklist:", error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to save checklist. Please try again.",
          variant: "destructive",
        });
      }
      return null;
    } finally {
      clearTimeout(saveTimeout);
      setIsSaving(false);
    }
  }, [marketId, selectedDay, user, toast]);

  const handleOpeningToggle = (id: string, status: ItemStatus) => {
    if (openingSubmitted) return;
    setOpeningStatuses(prev => {
      const next = { ...prev };
      if (status === "unchecked") {
        delete next[id];
      } else {
        next[id] = status;
      }
      return next;
    });
  };

  const handleClosingToggle = (id: string, status: ItemStatus) => {
    if (closingSubmitted) return;
    setClosingStatuses(prev => {
      const next = { ...prev };
      if (status === "unchecked") {
        delete next[id];
      } else {
        next[id] = status;
      }
      return next;
    });
  };

  const handleOpeningSaveDraft = async () => {
    const saved = await saveChecklist("opening", openingChecklistId, openingStatuses, openingNotes, openingGeneralNotes, false);
    if (saved) {
      setOpeningChecklistId(saved.id);
      toast({
        title: "Draft Saved",
        description: "Opening checks progress has been saved.",
      });
    }
  };

  const handleOpeningSubmit = async () => {
    const saved = await saveChecklist("opening", openingChecklistId, openingStatuses, openingNotes, openingGeneralNotes, true);
    if (saved) {
      setOpeningChecklistId(saved.id);
      setOpeningSubmitted(true);
      clearPersistedChecklist("opening");
      toast({
        title: "Opening Checks Submitted",
        description: `All ${openingCheckItems.length} items reviewed at ${new Date().toLocaleTimeString("en-GB")}`,
      });
    }
  };

  const handleClosingSaveDraft = async () => {
    const saved = await saveChecklist("closing", closingChecklistId, closingStatuses, closingNotes, closingGeneralNotes, false);
    if (saved) {
      setClosingChecklistId(saved.id);
      toast({
        title: "Draft Saved",
        description: "Closing checks progress has been saved.",
      });
    }
  };

  const handleClosingSubmit = async () => {
    const saved = await saveChecklist("closing", closingChecklistId, closingStatuses, closingNotes, closingGeneralNotes, true);
    if (saved) {
      setClosingChecklistId(saved.id);
      setClosingSubmitted(true);
      clearPersistedChecklist("closing");
      toast({
        title: "Closing Checks Submitted",
        description: `Market closed successfully at ${new Date().toLocaleTimeString("en-GB")}`,
      });
    }
  };

  const handlePackdownToggle = (id: string, status: ItemStatus) => {
    if (packdownSubmitted) return;
    setPackdownStatuses(prev => {
      const next = { ...prev };
      if (status === "unchecked") {
        delete next[id];
      } else {
        next[id] = status;
      }
      return next;
    });
  };

  const handlePackdownSaveDraft = async () => {
    const saved = await saveChecklist("packdown", packdownChecklistId, packdownStatuses, packdownNotes, packdownGeneralNotes, false);
    if (saved) {
      setPackdownChecklistId(saved.id);
      toast({
        title: "Draft Saved",
        description: "Pack down checks progress has been saved.",
      });
    }
  };

  const handlePackdownSubmit = async () => {
    const saved = await saveChecklist("packdown", packdownChecklistId, packdownStatuses, packdownNotes, packdownGeneralNotes, true);
    if (saved) {
      setPackdownChecklistId(saved.id);
      setPackdownSubmitted(true);
      clearPersistedChecklist("packdown");
      toast({
        title: "Pack Down Checks Submitted",
        description: `Pack down completed at ${new Date().toLocaleTimeString("en-GB")}`,
      });
    }
  };

  const generateHourlySlots = (): string[] => {
    if (!market) return [];
    const parseTime = (t: string) => {
      const [h, m] = t.split(":").map(Number);
      return h;
    };
    const start = parseTime(market.startTime || "07:00");
    const end = parseTime(market.endTime || "19:00");
    const slots: string[] = [];
    for (let h = start; h <= end; h++) {
      slots.push(`${String(h).padStart(2, "0")}:00`);
    }
    return slots;
  };

  const hourlySlots = generateHourlySlots();
  const checkedHours = new Set(bombChecksList.map(c => c.checkHour));

  const handleBombCheck = async (hour: string) => {
    if (!marketId || checkedHours.has(hour) || pendingBombChecksRef.current.has(hour)) return;
    pendingBombChecksRef.current.add(hour);

    const checkDate = selectedDay || market?.date || new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
    const checkedBy = user?.name || user?.email || "Market Manager";
    const note = bombCheckNote.trim() || undefined;

    const optimisticEntry: BombCheck = {
      id: `optimistic-${hour}-${Date.now()}`,
      marketId,
      checkDate,
      checkHour: hour,
      checkedBy: checkedBy || null,
      checkedAt: new Date(),
      note: note || null,
    };

    setBombChecksList(prev => [...prev, optimisticEntry]);
    setBombCheckNote("");
    clearPersistedBombCheckNote();

    try {
      const result = await submitOfflineFirst({
        kind: "bomb-check:create",
        url: `/api/markets/${marketId}/bomb-checks`,
        method: "POST",
        marketId,
        jsonBody: { checkDate, checkHour: hour, checkedBy, note },
        description: `Bomb check at ${hour}:00`,
        tempId: `bombcheck:${marketId}:${checkDate}`,
      });
      if (!result.ok) throw new Error(result.error || "Failed to record bomb check");
      const saved = (result.data ?? optimisticEntry) as BombCheck;
      setBombChecksList(prev => prev.map(c => c.id === optimisticEntry.id ? saved : c));
    } catch (error) {
      setBombChecksList(prev => prev.filter(c => c.id !== optimisticEntry.id));
      toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to record bomb check", variant: "destructive" });
    } finally {
      pendingBombChecksRef.current.delete(hour);
    }
  };

  const closingSummary = (
    <Card className="border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Today's Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
            <p className="text-2xl font-bold text-emerald-600" data-testid="text-traders-attended">{summaryData.tradersAttended}</p>
            <p className="text-sm text-slate-600">Traders Attended</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
            <p className="text-2xl font-bold text-blue-600" data-testid="text-capacity">{market?.capacity || 0}</p>
            <p className="text-sm text-slate-600">Market Capacity</p>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
            <p className="text-2xl font-bold text-amber-600" data-testid="text-incidents">{summaryData.incidentsCount}</p>
            <p className="text-sm text-slate-600">Incidents</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2" data-testid="text-page-title">
            Site Checklist
            <OfflineStatusPill matcher={`checklist:${marketId}:${selectedDay}:opening`} />
            <OfflineStatusPill matcher={`checklist:${marketId}:${selectedDay}:closing`} />
            <OfflineStatusPill matcher={`checklist:${marketId}:${selectedDay}:packdown`} />
            <OfflineStatusPill matcher={`bombcheck:${marketId}:${selectedDay}`} />
          </h1>
          <p className="text-slate-500 mt-1">Opening, closing and pack down checklists for {isMultiDay ? "each market day" : "today's market"}</p>
        </div>

        {isMultiDay && (
          <div className="grid pb-1" style={{ gridTemplateColumns: `repeat(${marketDays.length}, 1fr)` }} data-testid="day-selector">
            {marketDays.map((day, idx) => {
              const dayStr = format(day, "yyyy-MM-dd");
              const isSelected = selectedDay === dayStr;
              return (
                <button
                  key={dayStr}
                  onClick={() => setSelectedDay(dayStr)}
                  className={`min-w-0 px-2 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:bg-accent"
                  }`}
                  data-testid={`button-day-${idx + 1}`}
                >
                  <div>Day {idx + 1}</div>
                  <div className="text-xs opacity-80">{format(day, "EEE d MMM")}</div>
                </button>
              );
            })}
          </div>
        )}

        {!isCurrentDay && selectedDay && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="banner-readonly">
            <Eye className="h-5 w-5 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-700 font-medium">
              You are viewing {selectedDay < new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }) ? "a past" : "an upcoming"} day — checklists are read-only
            </p>
          </div>
        )}

        <ChecklistSection
          title="Opening Checks"
          description="Complete all safety and setup checks before traders arrive"
          checkItems={openingCheckItems}
          itemStatuses={openingStatuses}
          onToggle={handleOpeningToggle}
          notes={openingNotes}
          onNoteChange={(id, note) => setOpeningNotes({ ...openingNotes, [id]: note })}
          generalNotes={openingGeneralNotes}
          onGeneralNotesChange={setOpeningGeneralNotes}
          onSaveDraft={handleOpeningSaveDraft}
          onSubmit={handleOpeningSubmit}
          submitLabel="Submit Opening Checks"
          isSubmitted={openingSubmitted}
          isSaving={isSavingOpening}
          isReadOnly={!isCurrentDay || !marketStarted}
          colorScheme={{
            gradient: "bg-gradient-to-r from-emerald-500 to-teal-600",
            hoverGradient: "hover:from-emerald-600 hover:to-teal-700",
            checkedBorder: "border-emerald-200",
            checkedBg: "bg-emerald-50",
            checkedText: "text-emerald-700",
            checkedIcon: "text-emerald-500",
            progressTextColor: "text-emerald-100",
            progressSubColor: "text-emerald-100",
          }}
          icon={Sun}
        />

        {hourlySlots.length > 0 && (
          <Collapsible>
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur overflow-hidden">
              <CollapsibleTrigger asChild>
                <div className="cursor-pointer bg-gradient-to-r from-red-500 to-orange-600 p-6 transition-all duration-200 hover:opacity-95" data-testid="trigger-bomb-checks">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-white">
                      <Bomb className="h-8 w-8 text-white/80" />
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="text-xl font-bold">Hourly Bomb Checks</h2>
                          <Badge className="bg-white/20 text-white border-0">
                            {checkedHours.size === hourlySlots.length ? (
                              <><CheckCircle2 className="h-3 w-3 mr-1" /> All Complete</>
                            ) : (
                              <><Clock className="h-3 w-3 mr-1" /> {checkedHours.size}/{hourlySlots.length}</>
                            )}
                          </Badge>
                        </div>
                        <p className="text-sm mt-1 text-red-100">
                          Required hourly security sweep of all stalls
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="hidden sm:block w-32">
                        <Progress value={Math.round((checkedHours.size / hourlySlots.length) * 100)} className="h-2 bg-white/20" />
                        <p className="text-right text-white/80 text-xs mt-1">{Math.round((checkedHours.size / hourlySlots.length) * 100)}%</p>
                      </div>
                      <ChevronDown className="h-5 w-5 text-white transition-transform duration-200" />
                    </div>
                  </div>
                </div>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="p-6 space-y-4">
                  <div className="grid gap-3">
                    {hourlySlots.map((hour) => {
                      const check = bombChecksList.find(c => c.checkHour === hour);
                      const isChecked = !!check;
                      return (
                        <div
                          key={hour}
                          className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                            isChecked ? "border-emerald-200 bg-emerald-50" : "border-slate-100 bg-white"
                          }`}
                          data-testid={`bomb-check-${hour}`}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                                isChecked ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                              }`}>
                                {hour}
                              </div>
                              <div>
                                <p className={`font-medium ${isChecked ? "text-emerald-700" : "text-slate-700"}`}>
                                  {hour} Bomb Check
                                </p>
                                {isChecked && check && (
                                  <p className="text-xs text-emerald-600">
                                    Completed by {check.checkedBy || "Unknown"} at {new Date(check.checkedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                                    {check.note && <span className="ml-2 text-slate-500">— {check.note}</span>}
                                  </p>
                                )}
                              </div>
                            </div>
                            {isChecked ? (
                              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Done
                              </Badge>
                            ) : isCurrentDay && marketStarted ? (
                              <Button
                                size="sm"
                                className="gap-1.5 bg-red-600 hover:bg-red-700 text-white"
                                onClick={() => handleBombCheck(hour)}
                                data-testid={`button-bomb-check-${hour}`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Complete
                              </Button>
                            ) : (
                              <Badge variant="secondary" className="text-slate-500">
                                <Clock className="h-3 w-3 mr-1" /> Pending
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <Card className="border shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold">Add Note for Next Check</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Textarea
                        placeholder="Optional note to include with the next bomb check..."
                        value={bombCheckNote}
                        onChange={(e) => setBombCheckNote(e.target.value)}
                        disabled={!marketStarted}
                        className="text-sm min-h-[60px] resize-none"
                        data-testid="textarea-bomb-check-note"
                      />
                    </CardContent>
                  </Card>
                </div>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        )}

        {!isFinalDay && (
        <ChecklistSection
          title="Closing Checks"
          description="Complete all end-of-day tasks before leaving the site"
          checkItems={closingCheckItems}
          itemStatuses={closingStatuses}
          onToggle={handleClosingToggle}
          notes={closingNotes}
          onNoteChange={(id, note) => setClosingNotes({ ...closingNotes, [id]: note })}
          generalNotes={closingGeneralNotes}
          onGeneralNotesChange={setClosingGeneralNotes}
          onSaveDraft={handleClosingSaveDraft}
          onSubmit={handleClosingSubmit}
          submitLabel="Close Market"
          isSubmitted={closingSubmitted}
          isSaving={isSavingClosing}
          isReadOnly={!isCurrentDay || !marketStarted}
          requireNotesForNo={true}
          colorScheme={{
            gradient: "bg-gradient-to-r from-indigo-500 to-purple-600",
            hoverGradient: "hover:from-indigo-600 hover:to-purple-700",
            checkedBorder: "border-indigo-200",
            checkedBg: "bg-indigo-50",
            checkedText: "text-indigo-700",
            checkedIcon: "text-indigo-500",
            progressTextColor: "text-indigo-100",
            progressSubColor: "text-indigo-100",
          }}
          summaryContent={closingSummary}
          icon={Moon}
        />
        )}

        {isFinalDay && (
        <ChecklistSection
          title="Pack Down Checks"
          description="Complete pack down tasks for site takedown"
          checkItems={packdownCheckItems}
          itemStatuses={packdownStatuses}
          onToggle={handlePackdownToggle}
          notes={packdownNotes}
          onNoteChange={(id, note) => setPackdownNotes({ ...packdownNotes, [id]: note })}
          generalNotes={packdownGeneralNotes}
          onGeneralNotesChange={setPackdownGeneralNotes}
          onSaveDraft={handlePackdownSaveDraft}
          onSubmit={handlePackdownSubmit}
          submitLabel="Submit Pack Down"
          isSubmitted={packdownSubmitted}
          isSaving={isSavingPackdown}
          isReadOnly={!isCurrentDay || !marketStarted}
          colorScheme={{
            gradient: "bg-gradient-to-r from-orange-500 to-amber-600",
            hoverGradient: "hover:from-orange-600 hover:to-amber-700",
            checkedBorder: "border-orange-200",
            checkedBg: "bg-orange-50",
            checkedText: "text-orange-700",
            checkedIcon: "text-orange-500",
            progressTextColor: "text-orange-100",
            progressSubColor: "text-orange-100",
          }}
          icon={Package}
        />
        )}
      </div>
    </MarketManagerLayout>
  );
}

export default function SiteChecklist() {
  return (
    <ChecklistErrorBoundary storageType="session" storageKeyPrefix="checklist_">
      <SiteChecklistInner />
    </ChecklistErrorBoundary>
  );
}
