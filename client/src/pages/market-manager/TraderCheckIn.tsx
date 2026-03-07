import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { 
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  MapPin,
  AlertTriangle,
  UserCheck,
  Filter,
  MoreVertical,
  Loader2,
  Star,
  MessageSquarePlus
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TraderCheckIn as TraderCheckInType, Trader } from "@shared/schema";

interface TraderWithCheckIn {
  checkInId: string;
  traderId: string;
  name: string;
  business: string;
  stall: string;
  phone: string;
  category: string;
  status: "checked-in" | "expected" | "no-show" | "late" | "cancelled";
  checkedInAt?: string;
  notes?: string;
}

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none"
          data-testid={`star-${star}`}
        >
          <Star
            className={`h-6 w-6 transition-colors ${
              star <= value
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300 hover:text-amber-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function TraderCheckIn() {
  const { toast } = useToast();
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [feedbackTrader, setFeedbackTrader] = useState<TraderWithCheckIn | null>(null);
  const [feedbackData, setFeedbackData] = useState({
    attitudeRating: 0,
    presentationRating: 0,
    rulesRating: 0,
    comment: "",
  });

  const { data: checkIns = [], isLoading: checkInsLoading } = useQuery<TraderCheckInType[]>({
    queryKey: ["/api/markets", marketId, "check-ins"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
  });

  const { data: allTraders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) throw new Error("Failed to fetch traders");
      return res.json();
    },
  });

  const traders: TraderWithCheckIn[] = checkIns.map(checkIn => {
    const trader = allTraders.find(t => t.id === checkIn.traderId);
    return {
      checkInId: checkIn.id,
      traderId: checkIn.traderId,
      name: trader?.contactName || "Unknown",
      business: trader?.businessName || "Unknown Business",
      stall: checkIn.stallNumber || "TBD",
      phone: trader?.phone || "",
      category: trader?.category || "General",
      status: checkIn.status as TraderWithCheckIn["status"],
      checkedInAt: checkIn.checkedInAt ? new Date(checkIn.checkedInAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : undefined,
      notes: checkIn.notes || undefined,
    };
  });

  const updateCheckInMutation = useMutation({
    mutationFn: async ({ checkInId, status, notes }: { checkInId: string; status: string; notes?: string }) => {
      const res = await fetch(`/api/check-ins/${checkInId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status, 
          checkedInAt: status === 'checked-in' || status === 'late' ? new Date().toISOString() : null,
          notes 
        }),
      });
      if (!res.ok) throw new Error("Failed to update check-in");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "check-ins"] });
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: async (data: {
      traderId: string;
      marketId: string;
      attitudeRating?: number;
      presentationRating?: number;
      rulesRating?: number;
      comment?: string;
    }) => {
      const res = await fetch("/api/scorecard-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          submittedBy: "Market Manager",
          submitterRole: "market_manager",
        }),
      });
      if (!res.ok) throw new Error("Failed to submit feedback");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Feedback Submitted",
        description: "Your feedback has been recorded on the trader's scorecard",
      });
      setFeedbackTrader(null);
      setFeedbackData({ attitudeRating: 0, presentationRating: 0, rulesRating: 0, comment: "" });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCheckIn = (trader: TraderWithCheckIn) => {
    updateCheckInMutation.mutate({ checkInId: trader.checkInId, status: "checked-in" });
    toast({
      title: "Trader Checked In",
      description: `${trader.name} from ${trader.business} is now checked in`,
    });
  };

  const handleMarkNoShow = (trader: TraderWithCheckIn) => {
    updateCheckInMutation.mutate({ checkInId: trader.checkInId, status: "no-show" });
    toast({
      title: "Marked as No Show",
      description: `${trader.name} has been marked as a no show`,
      variant: "destructive",
    });
  };

  const handleLateCheckIn = (trader: TraderWithCheckIn) => {
    updateCheckInMutation.mutate({ checkInId: trader.checkInId, status: "late", notes: "Late arrival" });
    toast({
      title: "Late Check In",
      description: `${trader.name} checked in late at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`,
    });
  };

  const handleOpenFeedback = (trader: TraderWithCheckIn) => {
    setFeedbackTrader(trader);
    setFeedbackData({ attitudeRating: 0, presentationRating: 0, rulesRating: 0, comment: "" });
  };

  const handleSubmitFeedback = () => {
    if (!feedbackTrader) return;
    const hasAnyRating = feedbackData.attitudeRating > 0 || feedbackData.presentationRating > 0 || feedbackData.rulesRating > 0;
    if (!hasAnyRating && !feedbackData.comment.trim()) {
      toast({
        title: "No Feedback",
        description: "Please provide at least one rating or a comment",
        variant: "destructive",
      });
      return;
    }
    feedbackMutation.mutate({
      traderId: feedbackTrader.traderId,
      marketId,
      attitudeRating: feedbackData.attitudeRating || undefined,
      presentationRating: feedbackData.presentationRating || undefined,
      rulesRating: feedbackData.rulesRating || undefined,
      comment: feedbackData.comment.trim() || undefined,
    });
  };

  const filteredTraders = traders.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.stall.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "all") return matchesSearch;
    if (activeTab === "checked-in") return matchesSearch && (t.status === "checked-in" || t.status === "late");
    if (activeTab === "expected") return matchesSearch && t.status === "expected";
    if (activeTab === "issues") return matchesSearch && (t.status === "no-show" || t.status === "cancelled");
    return matchesSearch;
  });

  const stats = {
    total: traders.length,
    checkedIn: traders.filter(t => t.status === "checked-in" || t.status === "late").length,
    expected: traders.filter(t => t.status === "expected").length,
    issues: traders.filter(t => t.status === "no-show" || t.status === "cancelled").length,
  };

  const getStatusBadge = (status: TraderWithCheckIn["status"]) => {
    switch (status) {
      case "checked-in":
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100"><CheckCircle2 className="h-3 w-3 mr-1" /> Checked In</Badge>;
      case "late":
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100"><Clock className="h-3 w-3 mr-1" /> Late</Badge>;
      case "expected":
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100"><Clock className="h-3 w-3 mr-1" /> Expected</Badge>;
      case "no-show":
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100"><AlertTriangle className="h-3 w-3 mr-1" /> No Show</Badge>;
      case "cancelled":
        return <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100"><XCircle className="h-3 w-3 mr-1" /> Cancelled</Badge>;
    }
  };

  if (checkInsLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
            Trader Check-In
          </h1>
          <p className="text-slate-500 mt-1">Track and manage trader arrivals for today's market</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur border-l-4 border-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Traders</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-emerald-50 border-emerald-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-emerald-600">{stats.checkedIn}</p>
              <p className="text-sm text-emerald-700">Checked In</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-amber-50 border-amber-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{stats.expected}</p>
              <p className="text-sm text-amber-700">Expected</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50 border-red-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-red-600">{stats.issues}</p>
              <p className="text-sm text-red-700">Issues</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by name, business or stall..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-traders"
            />
          </div>
          <Button variant="outline" className="gap-2" data-testid="button-filter">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-100">
            <TabsTrigger value="all" data-testid="tab-all">All ({stats.total})</TabsTrigger>
            <TabsTrigger value="checked-in" data-testid="tab-checked-in">Checked In ({stats.checkedIn})</TabsTrigger>
            <TabsTrigger value="expected" data-testid="tab-expected">Expected ({stats.expected})</TabsTrigger>
            <TabsTrigger value="issues" data-testid="tab-issues">Issues ({stats.issues})</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            <div className="space-y-3">
              {filteredTraders.length === 0 ? (
                <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
                  <CardContent className="p-12 text-center">
                    <UserCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">No traders found matching your criteria</p>
                  </CardContent>
                </Card>
              ) : (
                filteredTraders.map((trader) => (
                  <Card 
                    key={trader.checkInId} 
                    className={`border-0 shadow-lg shadow-slate-200/50 transition-all duration-200 hover:shadow-xl ${
                      trader.status === "checked-in" || trader.status === "late" ? "bg-white/80" : 
                      trader.status === "expected" ? "bg-white" : 
                      "bg-slate-50"
                    } backdrop-blur`}
                    data-testid={`card-trader-${trader.traderId}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className={`font-semibold ${
                            trader.status === "checked-in" || trader.status === "late" ? "bg-emerald-100 text-emerald-700" :
                            trader.status === "expected" ? "bg-amber-100 text-amber-700" :
                            "bg-slate-100 text-slate-700"
                          }`}>
                            {trader.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 truncate">{trader.name}</p>
                            {getStatusBadge(trader.status)}
                          </div>
                          <p className="text-sm text-slate-600">{trader.business}</p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> Stall {trader.stall}
                            </span>
                            {trader.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {trader.phone}
                              </span>
                            )}
                            {trader.checkedInAt && (
                              <span className="flex items-center gap-1 text-emerald-600">
                                <Clock className="h-3 w-3" /> {trader.checkedInAt}
                              </span>
                            )}
                          </div>
                          {trader.notes && (
                            <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" /> {trader.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-violet-300 text-violet-700 hover:bg-violet-50 gap-1"
                            onClick={() => handleOpenFeedback(trader)}
                            data-testid={`button-feedback-${trader.traderId}`}
                          >
                            <MessageSquarePlus className="h-4 w-4" />
                            <span className="hidden sm:inline">Feedback</span>
                          </Button>
                          {trader.status === "expected" && (
                            <>
                              <Button 
                                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                                onClick={() => handleCheckIn(trader)}
                                disabled={updateCheckInMutation.isPending}
                                data-testid={`button-checkin-${trader.traderId}`}
                              >
                                <UserCheck className="h-4 w-4 mr-2" />
                                Check In
                              </Button>
                              <Button 
                                variant="outline"
                                className="border-amber-300 text-amber-700 hover:bg-amber-50"
                                onClick={() => handleLateCheckIn(trader)}
                                disabled={updateCheckInMutation.isPending}
                                data-testid={`button-late-${trader.traderId}`}
                              >
                                <Clock className="h-4 w-4 mr-2" />
                                Late
                              </Button>
                              <Button 
                                variant="outline"
                                className="border-red-300 text-red-700 hover:bg-red-50"
                                onClick={() => handleMarkNoShow(trader)}
                                disabled={updateCheckInMutation.isPending}
                                data-testid={`button-noshow-${trader.traderId}`}
                              >
                                <AlertTriangle className="h-4 w-4 mr-2" />
                                No Show
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="More options" data-testid={`button-more-${trader.traderId}`}>
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>
                                    <Phone className="h-4 w-4 mr-2" />
                                    Call Trader
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </>
                          )}
                          {(trader.status === "checked-in" || trader.status === "late") && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label="More options">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Phone className="h-4 w-4 mr-2" />
                                  Contact Trader
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          {(trader.status === "no-show" || trader.status === "cancelled") && (
                            <Button 
                              variant="outline" 
                              className="border-amber-300 text-amber-700 hover:bg-amber-50"
                              onClick={() => handleLateCheckIn(trader)}
                              disabled={updateCheckInMutation.isPending}
                              data-testid={`button-late-checkin-${trader.traderId}`}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Late Check In
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!feedbackTrader} onOpenChange={(open) => !open && setFeedbackTrader(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Trader Feedback</DialogTitle>
            <DialogDescription>
              Rate {feedbackTrader?.name} from {feedbackTrader?.business}. All ratings are optional.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Attitude / Professionalism</Label>
              <StarRating
                value={feedbackData.attitudeRating}
                onChange={(v) => setFeedbackData(d => ({ ...d, attitudeRating: v }))}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Stall Presentation</Label>
              <StarRating
                value={feedbackData.presentationRating}
                onChange={(v) => setFeedbackData(d => ({ ...d, presentationRating: v }))}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Following Market Rules</Label>
              <StarRating
                value={feedbackData.rulesRating}
                onChange={(v) => setFeedbackData(d => ({ ...d, rulesRating: v }))}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Comment (optional)</Label>
              <Textarea
                placeholder="Any additional notes..."
                value={feedbackData.comment}
                onChange={(e) => setFeedbackData(d => ({ ...d, comment: e.target.value }))}
                rows={3}
                data-testid="input-feedback-comment"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setFeedbackTrader(null)} data-testid="button-cancel-feedback">
                Cancel
              </Button>
              <Button
                onClick={handleSubmitFeedback}
                disabled={feedbackMutation.isPending}
                className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                data-testid="button-submit-feedback"
              >
                {feedbackMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Star className="h-4 w-4 mr-2" />
                )}
                Submit Feedback
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </MarketManagerLayout>
  );
}
