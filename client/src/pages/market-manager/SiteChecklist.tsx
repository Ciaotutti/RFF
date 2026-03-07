import { useState, useEffect } from "react";
import { useParams } from "wouter";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Camera,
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
  Sun
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Market } from "@shared/schema";

interface CheckItem {
  id: string;
  label: string;
  category: string;
  icon: React.ElementType;
  requiresPhoto?: boolean;
  requiresNote?: boolean;
}

const openingCheckItems: CheckItem[] = [
  { id: "gates", label: "Gates unlocked and secured open", category: "Access", icon: Shield },
  { id: "electricity", label: "Electricity supply tested and working", category: "Utilities", icon: Zap },
  { id: "water", label: "Water supply checked", category: "Utilities", icon: Droplets },
  { id: "toilets", label: "Toilets unlocked and stocked", category: "Facilities", icon: Droplets },
  { id: "bins", label: "Waste bins in position", category: "Facilities", icon: Trash2 },
  { id: "parking", label: "Trader parking area clear", category: "Access", icon: Car },
  { id: "signage", label: "Signage displayed correctly", category: "Site", icon: FileText },
  { id: "hazards", label: "Site checked for hazards", category: "Safety", icon: AlertTriangle, requiresNote: true },
  { id: "firstaid", label: "First aid kit checked", category: "Safety", icon: Shield },
  { id: "emergency", label: "Emergency exits clear", category: "Safety", icon: Shield },
  { id: "fireext", label: "Fire extinguishers accessible", category: "Safety", icon: Shield },
  { id: "stallmarks", label: "Stall markers visible", category: "Site", icon: Users },
];

const closingCheckItems: CheckItem[] = [
  { id: "traders-left", label: "All traders have vacated", category: "Traders", icon: Users },
  { id: "stalls-clear", label: "All stalls cleared and clean", category: "Traders", icon: Package },
  { id: "payments", label: "All stall fees collected", category: "Traders", icon: FileText },
  { id: "electricity-off", label: "Electricity supply turned off", category: "Utilities", icon: Zap },
  { id: "water-off", label: "Water supply turned off", category: "Utilities", icon: Zap },
  { id: "toilets-locked", label: "Toilets locked", category: "Facilities", icon: Lock },
  { id: "bins-emptied", label: "Waste bins emptied", category: "Facilities", icon: Trash2 },
  { id: "litter-clear", label: "Site cleared of litter", category: "Site", icon: Trash2 },
  { id: "signage-stored", label: "Signage stored away", category: "Site", icon: FileText },
  { id: "gates-locked", label: "All gates secured and locked", category: "Security", icon: Lock },
  { id: "site-checked", label: "Final site walkthrough complete", category: "Security", icon: Shield },
  { id: "incidents-logged", label: "All incidents logged in diary", category: "Admin", icon: ClipboardList, requiresNote: true },
];

function ChecklistSection({
  title,
  description,
  checkItems,
  checkedItems,
  onCheck,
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
}: {
  title: string;
  description: string;
  checkItems: CheckItem[];
  checkedItems: Set<string>;
  onCheck: (id: string) => void;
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
    checkboxChecked: string;
    progressTextColor: string;
    progressSubColor: string;
  };
  summaryContent?: React.ReactNode;
  icon: React.ElementType;
}) {
  const [open, setOpen] = useState(false);
  const progress = Math.round((checkedItems.size / checkItems.length) * 100);
  const isComplete = checkedItems.size === checkItems.length;
  const categories = Array.from(new Set(checkItems.map(item => item.category)));

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur overflow-hidden">
        <CollapsibleTrigger asChild>
          <div className={`cursor-pointer ${colorScheme.gradient} p-6 transition-all duration-200 hover:opacity-95`} data-testid={`trigger-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-white">
                <SectionIcon className="h-8 w-8 text-white/80" />
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold">{title}</h2>
                    <Badge
                      variant={isComplete ? "default" : "secondary"}
                      className={isComplete ? "bg-white/20 text-white border-0" : "bg-white/20 text-white border-0"}
                    >
                      {isComplete ? (
                        <><CheckCircle2 className="h-3 w-3 mr-1" /> Complete</>
                      ) : (
                        <><Clock className="h-3 w-3 mr-1" /> {checkedItems.size}/{checkItems.length}</>
                      )}
                    </Badge>
                  </div>
                  <p className={`text-sm mt-1 ${colorScheme.progressSubColor}`}>{description}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="hidden sm:block w-32">
                  <Progress value={progress} className="h-2 bg-white/20" />
                  <p className="text-right text-white/80 text-xs mt-1">{progress}%</p>
                </div>
                <ChevronDown className={`h-5 w-5 text-white transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </div>
            </div>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-6 space-y-6">
            {summaryContent}

            <div className="grid lg:grid-cols-2 gap-6">
              {categories.map((category) => (
                <Card key={category} className="border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      {category}
                      <Badge variant="secondary" className="ml-auto">
                        {checkItems.filter(i => i.category === category && checkedItems.has(i.id)).length}/
                        {checkItems.filter(i => i.category === category).length}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {checkItems
                      .filter(item => item.category === category)
                      .map((item) => (
                        <div 
                          key={item.id}
                          className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                            checkedItems.has(item.id) 
                              ? `${colorScheme.checkedBorder} ${colorScheme.checkedBg}` 
                              : 'border-slate-100 bg-white hover:border-slate-200'
                          }`}
                          data-testid={`check-item-${item.id}`}
                        >
                          <div className="flex items-start gap-3">
                            <Checkbox
                              id={item.id}
                              checked={checkedItems.has(item.id)}
                              onCheckedChange={() => onCheck(item.id)}
                              className={`mt-1 ${colorScheme.checkboxChecked}`}
                              data-testid={`checkbox-${item.id}`}
                            />
                            <div className="flex-1">
                              <label 
                                htmlFor={item.id}
                                className={`flex items-center gap-2 cursor-pointer font-medium ${
                                  checkedItems.has(item.id) ? colorScheme.checkedText : 'text-slate-700'
                                }`}
                              >
                                <item.icon className={`h-4 w-4 ${
                                  checkedItems.has(item.id) ? colorScheme.checkedIcon : 'text-slate-400'
                                }`} />
                                {item.label}
                              </label>
                              
                              {item.requiresNote && (
                                <div className="mt-2">
                                  <Textarea
                                    placeholder={title === "Opening Checks" ? "Add notes about any hazards found..." : "Summarize any incidents from today..."}
                                    value={notes[item.id] || ""}
                                    onChange={(e) => onNoteChange(item.id, e.target.value)}
                                    className="text-sm min-h-[60px]"
                                    data-testid={`textarea-${item.id}`}
                                  />
                                </div>
                              )}
                            </div>
                            
                            {item.requiresPhoto && (
                              <Button variant="ghost" size="icon" aria-label="Take photo" className="shrink-0">
                                <Camera className="h-4 w-4 text-slate-400" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">
                  {title === "Opening Checks" ? "Additional Notes" : "End of Day Notes"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder={title === "Opening Checks" 
                    ? "Any additional observations or notes for today's opening..." 
                    : "Any additional observations, issues to follow up, or notes for tomorrow..."}
                  value={generalNotes}
                  onChange={(e) => onGeneralNotesChange(e.target.value)}
                  className="min-h-[120px]"
                  data-testid={`textarea-general-notes-${title.toLowerCase().replace(/\s+/g, '-')}`}
                />
              </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row gap-4 justify-end">
              <Button variant="outline" className="gap-2" onClick={onSaveDraft} data-testid={`button-save-draft-${title.toLowerCase().replace(/\s+/g, '-')}`}>
                <Save className="h-4 w-4" />
                Save Draft
              </Button>
              <Button 
                className={`gap-2 ${colorScheme.gradient} ${colorScheme.hoverGradient}`}
                disabled={!isComplete}
                onClick={onSubmit}
                data-testid={`button-submit-${title.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Send className="h-4 w-4" />
                {submitLabel}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

export default function SiteChecklist() {
  const { marketId } = useParams<{ marketId: string }>();
  const { toast } = useToast();

  const [openingChecked, setOpeningChecked] = useState<Set<string>>(new Set());
  const [openingNotes, setOpeningNotes] = useState<Record<string, string>>({});
  const [openingGeneralNotes, setOpeningGeneralNotes] = useState("");

  const [closingChecked, setClosingChecked] = useState<Set<string>>(new Set());
  const [closingNotes, setClosingNotes] = useState<Record<string, string>>({});
  const [closingGeneralNotes, setClosingGeneralNotes] = useState("");

  const [market, setMarket] = useState<Market | null>(null);
  const [summaryData, setSummaryData] = useState({
    tradersAttended: 0,
    photosCount: 0,
    incidentsCount: 0
  });

  useEffect(() => {
    if (marketId) {
      fetch(`/api/markets/${marketId}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => setMarket(data));

      fetch(`/api/markets/${marketId}/summary-data`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data) {
            const attended = data.checkIns?.filter((c: any) => c.status === 'checked-in').length || 0;
            setSummaryData({
              tradersAttended: attended,
              photosCount: data.photos?.length || 0,
              incidentsCount: data.incidents?.length || 0
            });
          }
        });
    }
  }, [marketId]);

  const handleOpeningCheck = (id: string) => {
    const newChecked = new Set(openingChecked);
    if (newChecked.has(id)) {
      newChecked.delete(id);
    } else {
      newChecked.add(id);
    }
    setOpeningChecked(newChecked);
  };

  const handleClosingCheck = (id: string) => {
    const newChecked = new Set(closingChecked);
    if (newChecked.has(id)) {
      newChecked.delete(id);
    } else {
      newChecked.add(id);
    }
    setClosingChecked(newChecked);
  };

  const closingSummary = (
    <Card className="border shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Today's Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
            <p className="text-2xl font-bold text-emerald-600" data-testid="text-traders-attended">{summaryData.tradersAttended}</p>
            <p className="text-sm text-slate-600">Traders Attended</p>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-center">
            <p className="text-2xl font-bold text-blue-600" data-testid="text-capacity">{market?.capacity || 0}</p>
            <p className="text-sm text-slate-600">Market Capacity</p>
          </div>
          <div className="p-4 rounded-xl bg-violet-50 border border-violet-100 text-center">
            <p className="text-2xl font-bold text-violet-600" data-testid="text-photos">{summaryData.photosCount}</p>
            <p className="text-sm text-slate-600">Photos Taken</p>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
            <p className="text-2xl font-bold text-amber-600" data-testid="text-incidents">{summaryData.incidentsCount}</p>
            <p className="text-sm text-slate-600">Incidents</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
            Site Checklist
          </h1>
          <p className="text-slate-500 mt-1">Opening and closing checklists for today's market</p>
        </div>

        <ChecklistSection
          title="Opening Checks"
          description="Complete all safety and setup checks before traders arrive"
          checkItems={openingCheckItems}
          checkedItems={openingChecked}
          onCheck={handleOpeningCheck}
          notes={openingNotes}
          onNoteChange={(id, note) => setOpeningNotes({ ...openingNotes, [id]: note })}
          generalNotes={openingGeneralNotes}
          onGeneralNotesChange={setOpeningGeneralNotes}
          onSaveDraft={() => {
            toast({
              title: "Draft Saved",
              description: "Opening checks progress has been saved.",
            });
          }}
          onSubmit={() => {
            toast({
              title: "Opening Checks Submitted",
              description: `All ${openingCheckItems.length} items verified at ${new Date().toLocaleTimeString()}`,
            });
          }}
          submitLabel="Submit Opening Checks"
          colorScheme={{
            gradient: "bg-gradient-to-r from-emerald-500 to-teal-600",
            hoverGradient: "hover:from-emerald-600 hover:to-teal-700",
            checkedBorder: "border-emerald-200",
            checkedBg: "bg-emerald-50",
            checkedText: "text-emerald-700",
            checkedIcon: "text-emerald-500",
            checkboxChecked: "data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500",
            progressTextColor: "text-emerald-100",
            progressSubColor: "text-emerald-100",
          }}
          icon={Sun}
        />

        <ChecklistSection
          title="Closing Checks"
          description="Complete all end-of-day tasks before leaving the site"
          checkItems={closingCheckItems}
          checkedItems={closingChecked}
          onCheck={handleClosingCheck}
          notes={closingNotes}
          onNoteChange={(id, note) => setClosingNotes({ ...closingNotes, [id]: note })}
          generalNotes={closingGeneralNotes}
          onGeneralNotesChange={setClosingGeneralNotes}
          onSaveDraft={() => {
            toast({
              title: "Draft Saved",
              description: "Closing checks progress has been saved.",
            });
          }}
          onSubmit={() => {
            toast({
              title: "Closing Checks Submitted",
              description: `Market closed successfully at ${new Date().toLocaleTimeString()}`,
            });
          }}
          submitLabel="Close Market"
          colorScheme={{
            gradient: "bg-gradient-to-r from-indigo-500 to-purple-600",
            hoverGradient: "hover:from-indigo-600 hover:to-purple-700",
            checkedBorder: "border-indigo-200",
            checkedBg: "bg-indigo-50",
            checkedText: "text-indigo-700",
            checkedIcon: "text-indigo-500",
            checkboxChecked: "data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500",
            progressTextColor: "text-indigo-100",
            progressSubColor: "text-indigo-100",
          }}
          summaryContent={closingSummary}
          icon={Moon}
        />
      </div>
    </MarketManagerLayout>
  );
}
