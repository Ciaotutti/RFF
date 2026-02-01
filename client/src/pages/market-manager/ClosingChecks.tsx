import { useState, useEffect } from "react";
import { useParams } from "wouter";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Save,
  Shield,
  Zap,
  Lock,
  Trash2,
  Users,
  FileText,
  Send,
  Moon,
  Package,
  ClipboardList
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Market } from "@shared/schema";

interface CheckItem {
  id: string;
  label: string;
  category: string;
  icon: React.ElementType;
  requiresNote?: boolean;
}

const checkItems: CheckItem[] = [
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

export default function ClosingChecks() {
  const { marketId } = useParams<{ marketId: string }>();
  const { toast } = useToast();
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [generalNotes, setGeneralNotes] = useState("");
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

  const handleCheck = (id: string) => {
    const newChecked = new Set(checkedItems);
    if (newChecked.has(id)) {
      newChecked.delete(id);
    } else {
      newChecked.add(id);
    }
    setCheckedItems(newChecked);
  };

  const handleNoteChange = (id: string, note: string) => {
    setNotes({ ...notes, [id]: note });
  };

  const progress = Math.round((checkedItems.size / checkItems.length) * 100);
  const isComplete = checkedItems.size === checkItems.length;

  const handleSubmit = () => {
    toast({
      title: "Closing Checks Submitted",
      description: `Market closed successfully at ${new Date().toLocaleTimeString()}`,
    });
  };

  const categories = Array.from(new Set(checkItems.map(item => item.category)));

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Closing Checks
            </h1>
            <p className="text-slate-500 mt-1">Complete all end-of-day tasks before leaving the site</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge 
              variant={isComplete ? "default" : "secondary"}
              className={isComplete ? "bg-indigo-500" : ""}
            >
              {isComplete ? (
                <><CheckCircle2 className="h-3 w-3 mr-1" /> Complete</>
              ) : (
                <><Clock className="h-3 w-3 mr-1" /> In Progress</>
              )}
            </Badge>
          </div>
        </div>

        {/* Progress Card */}
        <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-r from-indigo-500 to-purple-600">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="text-white flex items-center gap-4">
                <Moon className="h-10 w-10 text-white/80" />
                <div>
                  <p className="text-lg font-semibold">End of Day Checklist</p>
                  <p className="text-indigo-100">
                    {checkedItems.size} of {checkItems.length} items completed
                  </p>
                </div>
              </div>
              <div className="flex-1 max-w-md">
                <Progress value={progress} className="h-4 bg-white/20" />
                <p className="text-right text-white font-bold mt-2">{progress}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Day Summary */}
        <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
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

        {/* Checklist by Category */}
        <div className="grid lg:grid-cols-2 gap-6">
          {categories.map((category) => (
            <Card key={category} className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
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
                          ? 'border-indigo-200 bg-indigo-50' 
                          : 'border-slate-100 bg-white hover:border-slate-200'
                      }`}
                      data-testid={`check-item-${item.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id={item.id}
                          checked={checkedItems.has(item.id)}
                          onCheckedChange={() => handleCheck(item.id)}
                          className="mt-1 data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500"
                          data-testid={`checkbox-${item.id}`}
                        />
                        <div className="flex-1">
                          <label 
                            htmlFor={item.id}
                            className={`flex items-center gap-2 cursor-pointer font-medium ${
                              checkedItems.has(item.id) ? 'text-indigo-700' : 'text-slate-700'
                            }`}
                          >
                            <item.icon className={`h-4 w-4 ${
                              checkedItems.has(item.id) ? 'text-indigo-500' : 'text-slate-400'
                            }`} />
                            {item.label}
                          </label>
                          
                          {item.requiresNote && (
                            <div className="mt-2">
                              <Textarea
                                placeholder="Summarize any incidents from today..."
                                value={notes[item.id] || ""}
                                onChange={(e) => handleNoteChange(item.id, e.target.value)}
                                className="text-sm min-h-[60px]"
                                data-testid={`textarea-${item.id}`}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* General Notes */}
        <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">End of Day Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Any additional observations, issues to follow up, or notes for tomorrow..."
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              className="min-h-[120px]"
              data-testid="textarea-general-notes"
            />
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-end">
          <Button variant="outline" className="gap-2" data-testid="button-save-draft">
            <Save className="h-4 w-4" />
            Save Draft
          </Button>
          <Button 
            className="gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700"
            disabled={!isComplete}
            onClick={handleSubmit}
            data-testid="button-submit-checks"
          >
            <Send className="h-4 w-4" />
            Close Market
          </Button>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
