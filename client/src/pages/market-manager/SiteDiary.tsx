import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  BookOpen,
  Plus,
  Clock,
  AlertTriangle,
  Info,
  CheckCircle2,
  MessageSquare,
  Search,
  Filter,
  Edit2,
  Trash2,
  Cloud,
  Users,
  Wrench,
  ShieldAlert
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  category: "general" | "incident" | "weather" | "trader" | "maintenance" | "safety";
  priority: "low" | "medium" | "high";
  timestamp: string;
  author: string;
}

const mockEntries: DiaryEntry[] = [
  {
    id: "1",
    title: "Trader dispute at Row A",
    content: "Two traders had a disagreement over stall boundary. Resolved by reconfirming allocated spaces. Both parties satisfied with outcome.",
    category: "trader",
    priority: "medium",
    timestamp: "11:30",
    author: "Jamie Davies",
  },
  {
    id: "2",
    title: "Weather update - Rain expected",
    content: "Met Office shows rain arriving around 2pm. Advised all traders to secure their stock and covers. Extra tarpaulins distributed.",
    category: "weather",
    priority: "medium",
    timestamp: "10:45",
    author: "Jamie Davies",
  },
  {
    id: "3",
    title: "First aid incident",
    content: "Visitor slipped near Row B entrance. Minor graze to knee. First aid administered. Wet floor sign placed and area monitored.",
    category: "safety",
    priority: "high",
    timestamp: "10:15",
    author: "Jamie Davies",
  },
  {
    id: "4",
    title: "Power issue at stall C12",
    content: "Electrical trip affecting three stalls. Electrician called and resolved within 20 minutes. All traders back online.",
    category: "maintenance",
    priority: "high",
    timestamp: "09:30",
    author: "Jamie Davies",
  },
  {
    id: "5",
    title: "Opening complete",
    content: "All opening checks completed. 28 traders present out of 32 booked. Weather clear at start.",
    category: "general",
    priority: "low",
    timestamp: "09:00",
    author: "Jamie Davies",
  },
];

const categoryConfig = {
  general: { icon: Info, color: "bg-slate-100 text-slate-700", label: "General" },
  incident: { icon: AlertTriangle, color: "bg-red-100 text-red-700", label: "Incident" },
  weather: { icon: Cloud, color: "bg-blue-100 text-blue-700", label: "Weather" },
  trader: { icon: Users, color: "bg-emerald-100 text-emerald-700", label: "Trader" },
  maintenance: { icon: Wrench, color: "bg-amber-100 text-amber-700", label: "Maintenance" },
  safety: { icon: ShieldAlert, color: "bg-purple-100 text-purple-700", label: "Safety" },
};

const priorityConfig = {
  low: { color: "bg-slate-100 text-slate-600", label: "Low" },
  medium: { color: "bg-amber-100 text-amber-700", label: "Medium" },
  high: { color: "bg-red-100 text-red-700", label: "High" },
};

export default function SiteDiary() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<DiaryEntry[]>(mockEntries);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({
    title: "",
    content: "",
    category: "general" as DiaryEntry["category"],
    priority: "medium" as DiaryEntry["priority"],
  });

  const handleAddEntry = () => {
    if (newEntry.title && newEntry.content) {
      const entry: DiaryEntry = {
        id: Date.now().toString(),
        ...newEntry,
        timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        author: "Jamie Davies",
      };
      setEntries([entry, ...entries]);
      toast({
        title: "Entry Added",
        description: "Your diary entry has been saved",
      });
      setDialogOpen(false);
      setNewEntry({ title: "", content: "", category: "general", priority: "medium" });
    }
  };

  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
    toast({
      title: "Entry Deleted",
      description: "The diary entry has been removed",
    });
  };

  const filteredEntries = entries.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    total: entries.length,
    highPriority: entries.filter(e => e.priority === "high").length,
    incidents: entries.filter(e => e.category === "incident" || e.category === "safety").length,
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Site Diary
            </h1>
            <p className="text-slate-500 mt-1">Log all market activities, incidents, and observations</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700" data-testid="button-new-entry">
                <Plus className="h-4 w-4" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Diary Entry</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <Input
                  placeholder="Entry title"
                  value={newEntry.title}
                  onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
                  data-testid="input-entry-title"
                />
                <Textarea
                  placeholder="Describe what happened..."
                  value={newEntry.content}
                  onChange={(e) => setNewEntry({ ...newEntry, content: e.target.value })}
                  className="min-h-[120px]"
                  data-testid="textarea-entry-content"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select 
                    value={newEntry.category} 
                    onValueChange={(val) => setNewEntry({ ...newEntry, category: val as DiaryEntry["category"] })}
                  >
                    <SelectTrigger data-testid="select-entry-category">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="incident">Incident</SelectItem>
                      <SelectItem value="weather">Weather</SelectItem>
                      <SelectItem value="trader">Trader</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                      <SelectItem value="safety">Safety</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select 
                    value={newEntry.priority} 
                    onValueChange={(val) => setNewEntry({ ...newEntry, priority: val as DiaryEntry["priority"] })}
                  >
                    <SelectTrigger data-testid="select-entry-priority">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low Priority</SelectItem>
                      <SelectItem value="medium">Medium Priority</SelectItem>
                      <SelectItem value="high">High Priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  className="w-full bg-gradient-to-r from-blue-500 to-indigo-600"
                  onClick={handleAddEntry}
                  disabled={!newEntry.title || !newEntry.content}
                  data-testid="button-save-entry"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Save Entry
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur border-l-4 border-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Entries</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50 border-red-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-red-600">{stats.highPriority}</p>
              <p className="text-sm text-red-700">High Priority</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-amber-50 border-amber-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{stats.incidents}</p>
              <p className="text-sm text-amber-700">Incidents/Safety</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search diary entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-entries"
            />
          </div>
          <Button variant="outline" className="gap-2" data-testid="button-filter-entries">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>

        {/* Timeline */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-slate-400" />
            Today's Log
          </h2>

          {filteredEntries.length === 0 ? (
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
              <CardContent className="p-12 text-center">
                <MessageSquare className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No entries found</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => setDialogOpen(true)}
                >
                  Add First Entry
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-200" />

              <div className="space-y-4">
                {filteredEntries.map((entry, idx) => {
                  const catConfig = categoryConfig[entry.category];
                  const Icon = catConfig.icon;
                  
                  return (
                    <div key={entry.id} className="relative pl-16" data-testid={`card-entry-${entry.id}`}>
                      {/* Timeline dot */}
                      <div className={`absolute left-3 w-6 h-6 rounded-full flex items-center justify-center ${catConfig.color}`}>
                        <Icon className="h-3 w-3" />
                      </div>

                      <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur hover:shadow-xl transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge className={catConfig.color}>
                                  {catConfig.label}
                                </Badge>
                                <Badge className={priorityConfig[entry.priority].color}>
                                  {priorityConfig[entry.priority].label}
                                </Badge>
                                <span className="text-sm text-slate-400 flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {entry.timestamp}
                                </span>
                              </div>
                              <h3 className="font-semibold text-slate-900">{entry.title}</h3>
                              <p className="text-slate-600 mt-1">{entry.content}</p>
                              <div className="flex items-center gap-2 mt-3">
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback className="text-xs bg-slate-100">JD</AvatarFallback>
                                </Avatar>
                                <span className="text-sm text-slate-500">{entry.author}</span>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" aria-label="Edit entry" className="text-slate-400 hover:text-slate-600">
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-slate-400 hover:text-red-600"
                                onClick={() => handleDeleteEntry(entry.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </MarketManagerLayout>
  );
}
