import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  MessageSquare, 
  Star, 
  ThumbsUp, 
  ThumbsDown,
  User,
  Calendar,
  Search,
  Plus,
  TrendingUp,
  AlertTriangle,
  Loader2
} from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Trader } from "@shared/schema";

interface PerformanceNote {
  id: string;
  trader: string;
  stall: string;
  type: "positive" | "negative" | "neutral";
  category: string;
  note: string;
  author: string;
  date: string;
}

const noteCategories = [
  "Stall Presentation",
  "Customer Service",
  "Punctuality",
  "Product Quality",
  "Compliance",
  "Team Player",
  "Pack-down",
  "General Feedback",
];

export default function OrganiserPerformanceNotes() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [isLoadingTraders, setIsLoadingTraders] = useState(true);

  useEffect(() => {
    const fetchTraders = async () => {
      try {
        const response = await fetch('/api/traders');
        if (response.ok) {
          const data = await response.json();
          setTraders(data.filter((t: Trader) => t.status === 'active'));
        }
      } catch (error) {
        console.error("Error fetching traders:", error);
      } finally {
        setIsLoadingTraders(false);
      }
    };
    fetchTraders();
  }, []);

  const notes: PerformanceNote[] = [
    {
      id: "1",
      trader: "Sarah's Sourdough",
      stall: "A01",
      type: "positive",
      category: "Stall Presentation",
      note: "Beautifully arranged display today. Several customers commented on how inviting it looked. Great use of props and signage.",
      author: "Jamie D.",
      date: "Today, 11:30 AM",
    },
    {
      id: "2",
      trader: "Coffee Corner",
      stall: "A08",
      type: "positive",
      category: "Customer Service",
      note: "Exceptional customer service. Handled a complaint professionally and turned an unhappy customer into a regular. Great attitude.",
      author: "Jamie D.",
      date: "Today, 10:15 AM",
    },
    {
      id: "3",
      trader: "Mike's Vintage Records",
      stall: "B05",
      type: "negative",
      category: "Punctuality",
      note: "Third no-show this month without advance notice. Need to have a conversation about reliability.",
      author: "Jamie D.",
      date: "Today, 09:00 AM",
    },
    {
      id: "4",
      trader: "Craft Candles",
      stall: "B04",
      type: "neutral",
      category: "Compliance",
      note: "Reminded about fire safety regulations for candle displays. Need to use proper holders and keep flames supervised.",
      author: "Sarah M.",
      date: "Yesterday",
    },
    {
      id: "5",
      trader: "The Olive Branch",
      stall: "A05",
      type: "positive",
      category: "Team Player",
      note: "Helped the new trader next door set up their gazebo. Always willing to lend a hand to others.",
      author: "Jamie D.",
      date: "Yesterday",
    },
    {
      id: "6",
      trader: "Plant Paradise",
      stall: "B08",
      type: "negative",
      category: "Pack-down",
      note: "Left some debris and soil on the stall after pack-down. Reminded about leaving the space clean.",
      author: "Sarah M.",
      date: "Last week",
    },
    {
      id: "7",
      trader: "Artisan Cheese Co",
      stall: "A03",
      type: "neutral",
      category: "Compliance",
      note: "Food hygiene certificate has expired. Trader promised to provide renewed certificate by next market.",
      author: "Jamie D.",
      date: "Last week",
    },
  ];

  const filteredNotes = notes.filter(note => {
    const matchesSearch = searchTerm === "" ||
      note.trader.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.note.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterType || note.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: notes.length,
    positive: notes.filter(n => n.type === "positive").length,
    negative: notes.filter(n => n.type === "negative").length,
    neutral: notes.filter(n => n.type === "neutral").length,
  };

  const typeConfig = {
    positive: { label: "Positive", icon: ThumbsUp, color: "bg-green-100 text-green-700 border-green-200", iconColor: "text-green-600" },
    negative: { label: "Needs Improvement", icon: ThumbsDown, color: "bg-red-100 text-red-700 border-red-200", iconColor: "text-red-600" },
    neutral: { label: "Note", icon: MessageSquare, color: "bg-blue-100 text-blue-700 border-blue-200", iconColor: "text-blue-600" },
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Performance Notes
            </h1>
            <p className="text-muted-foreground mt-1">Track trader behavior, presentation, and customer feedback</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-add-note">
                <Plus className="h-4 w-4" />
                Add Note
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]" data-testid="dialog-add-note">
              <DialogHeader>
                <DialogTitle className="text-xl font-serif">Add Performance Note</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Trader</Label>
                  <Select>
                    <SelectTrigger data-testid="select-trader">
                      <SelectValue placeholder="Select trader" />
                    </SelectTrigger>
                    <SelectContent>
                      {isLoadingTraders ? (
                        <div className="flex items-center justify-center p-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                        </div>
                      ) : traders.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          No active traders found
                        </div>
                      ) : (
                        traders.map((trader) => (
                          <SelectItem key={trader.id} value={trader.id}>
                            {trader.businessName}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Note Type</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {Object.entries(typeConfig).map(([key, config]) => (
                      <button
                        key={key}
                        className={cn(
                          "p-3 rounded-lg border text-center transition-all hover:shadow-sm",
                          "hover:border-primary/50"
                        )}
                        data-testid={`button-type-${key}`}
                      >
                        <config.icon className={cn("h-5 w-5 mx-auto mb-1", config.iconColor)} />
                        <span className="text-xs">{config.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select>
                    <SelectTrigger data-testid="select-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {noteCategories.map(cat => (
                        <SelectItem key={cat} value={cat.toLowerCase().replace(/\s/g, '-')}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Note</Label>
                  <Textarea 
                    placeholder="Describe the observation or feedback..."
                    className="min-h-[120px]"
                    data-testid="textarea-note"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel">Cancel</Button>
                  <Button onClick={() => setDialogOpen(false)} data-testid="button-submit-note">
                    Save Note
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="card-total-notes">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-notes">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Notes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card 
            className="cursor-pointer hover:shadow-md transition-shadow" 
            onClick={() => setFilterType(filterType === "positive" ? null : "positive")}
            data-testid="card-positive-notes"
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <ThumbsUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-positive-notes">{stats.positive}</p>
                  <p className="text-sm text-muted-foreground">Positive</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card 
            className="cursor-pointer hover:shadow-md transition-shadow" 
            onClick={() => setFilterType(filterType === "negative" ? null : "negative")}
            data-testid="card-negative-notes"
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <ThumbsDown className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-negative-notes">{stats.negative}</p>
                  <p className="text-sm text-muted-foreground">Needs Work</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card 
            className="cursor-pointer hover:shadow-md transition-shadow" 
            onClick={() => setFilterType(filterType === "neutral" ? null : "neutral")}
            data-testid="card-neutral-notes"
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-neutral-notes">{stats.neutral}</p>
                  <p className="text-sm text-muted-foreground">General Notes</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Recent Notes</CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search notes..." 
                    className="pl-9 w-[200px]"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search"
                  />
                </div>
                {filterType && (
                  <Button variant="ghost" size="sm" onClick={() => setFilterType(null)} data-testid="button-clear-filter">
                    Clear filter
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredNotes.map((note) => {
                const config = typeConfig[note.type];
                return (
                  <div 
                    key={note.id}
                    className="p-4 rounded-lg border bg-card hover:shadow-md transition-all"
                    data-testid={`note-${note.id}`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                        note.type === "positive" ? "bg-green-100" :
                        note.type === "negative" ? "bg-red-100" : "bg-blue-100"
                      )}>
                        <config.icon className={cn("h-5 w-5", config.iconColor)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <h3 className="font-medium" data-testid={`text-trader-${note.id}`}>{note.trader}</h3>
                          <Badge variant="outline" data-testid={`badge-stall-${note.id}`}>{note.stall}</Badge>
                          <Badge variant="outline" className={config.color} data-testid={`badge-type-${note.id}`}>
                            {config.label}
                          </Badge>
                          <Badge variant="outline" className="bg-muted" data-testid={`badge-category-${note.id}`}>
                            {note.category}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground" data-testid={`text-note-${note.id}`}>{note.note}</p>
                        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1" data-testid={`text-author-${note.id}`}>
                            <User className="h-3 w-3" />
                            {note.author}
                          </span>
                          <span className="flex items-center gap-1" data-testid={`text-date-${note.id}`}>
                            <Calendar className="h-3 w-3" />
                            {note.date}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card data-testid="card-top-performers">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Top Performers
              </CardTitle>
              <CardDescription>Traders with the most positive notes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: "Sarah's Sourdough", notes: 8, rating: 5 },
                  { name: "The Olive Branch", notes: 6, rating: 5 },
                  { name: "Coffee Corner", notes: 5, rating: 4 },
                ].map((trader, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50" data-testid={`top-performer-${index}`}>
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium" data-testid={`text-performer-name-${index}`}>{trader.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">{trader.notes} notes</span>
                      <div className="flex">
                        {Array.from({ length: trader.rating }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 text-amber-400 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-needs-attention">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Needs Attention
              </CardTitle>
              <CardDescription>Traders with improvement notes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: "Mike's Vintage Records", issues: 3, lastIssue: "Punctuality" },
                  { name: "Plant Paradise", issues: 1, lastIssue: "Pack-down" },
                ].map((trader, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50" data-testid={`needs-attention-${index}`}>
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-sm font-bold">
                        !
                      </span>
                      <span className="font-medium" data-testid={`text-attention-name-${index}`}>{trader.name}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-red-600" data-testid={`text-issues-${index}`}>{trader.issues} issue{trader.issues > 1 ? 's' : ''}</p>
                      <p className="text-xs text-muted-foreground">{trader.lastIssue}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </OrganiserLayout>
  );
}
