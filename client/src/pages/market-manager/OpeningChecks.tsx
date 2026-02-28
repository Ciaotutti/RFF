import { useState } from "react";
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
  Camera,
  Save,
  Shield,
  Zap,
  Droplets,
  Car,
  Users,
  Trash2,
  FileText,
  Send
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CheckItem {
  id: string;
  label: string;
  category: string;
  icon: React.ElementType;
  requiresPhoto?: boolean;
  requiresNote?: boolean;
}

const checkItems: CheckItem[] = [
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

export default function OpeningChecks() {
  const { toast } = useToast();
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [generalNotes, setGeneralNotes] = useState("");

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
      title: "Opening Checks Submitted",
      description: `All ${checkItems.length} items verified at ${new Date().toLocaleTimeString()}`,
    });
  };

  const categories = [...new Set(checkItems.map(item => item.category))];

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Opening Checks
            </h1>
            <p className="text-slate-500 mt-1">Complete all safety and setup checks before traders arrive</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge 
              variant={isComplete ? "default" : "secondary"}
              className={isComplete ? "bg-emerald-500" : ""}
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
        <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-r from-emerald-500 to-teal-600">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="text-white">
                <p className="text-lg font-semibold">Checklist Progress</p>
                <p className="text-emerald-100">
                  {checkedItems.size} of {checkItems.length} items completed
                </p>
              </div>
              <div className="flex-1 max-w-md">
                <Progress value={progress} className="h-4 bg-white/20" />
                <p className="text-right text-white font-bold mt-2">{progress}%</p>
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
                          ? 'border-emerald-200 bg-emerald-50' 
                          : 'border-slate-100 bg-white hover:border-slate-200'
                      }`}
                      data-testid={`check-item-${item.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id={item.id}
                          checked={checkedItems.has(item.id)}
                          onCheckedChange={() => handleCheck(item.id)}
                          className="mt-1 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                          data-testid={`checkbox-${item.id}`}
                        />
                        <div className="flex-1">
                          <label 
                            htmlFor={item.id}
                            className={`flex items-center gap-2 cursor-pointer font-medium ${
                              checkedItems.has(item.id) ? 'text-emerald-700' : 'text-slate-700'
                            }`}
                          >
                            <item.icon className={`h-4 w-4 ${
                              checkedItems.has(item.id) ? 'text-emerald-500' : 'text-slate-400'
                            }`} />
                            {item.label}
                          </label>
                          
                          {item.requiresNote && (
                            <div className="mt-2">
                              <Textarea
                                placeholder="Add notes about any hazards found..."
                                value={notes[item.id] || ""}
                                onChange={(e) => handleNoteChange(item.id, e.target.value)}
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

        {/* General Notes */}
        <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Additional Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Any additional observations or notes for today's opening..."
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
            className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
            disabled={!isComplete}
            onClick={handleSubmit}
            data-testid="button-submit-checks"
          >
            <Send className="h-4 w-4" />
            Submit Opening Checks
          </Button>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
