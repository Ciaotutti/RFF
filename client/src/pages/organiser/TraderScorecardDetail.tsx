import { useState } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Star,
  UserCheck,
  Shield,
  ArrowLeft,
  Loader2,
  MessageSquarePlus,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  Flag,
  ThumbsUp,
  Info,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import type { Trader, ScorecardFeedback, ScorecardNote, Market } from "@shared/schema";

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="focus:outline-none"
        >
          <Star
            className={`h-6 w-6 transition-colors ${
              star <= value ? "fill-amber-400 text-amber-400" : "text-slate-300 hover:text-amber-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function DisplayStars({ rating }: { rating: number }) {
  if (rating === 0) return <span className="text-sm text-slate-400">Not rated</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

function isDocumentExpired(expiryDate: string): boolean {
  return new Date(expiryDate) < new Date();
}

function getNoteTypeIcon(type: string) {
  switch (type) {
    case "positive": return <ThumbsUp className="h-4 w-4 text-emerald-600" />;
    case "warning": return <AlertTriangle className="h-4 w-4 text-amber-600" />;
    case "complaint": return <Flag className="h-4 w-4 text-red-600" />;
    default: return <Info className="h-4 w-4 text-blue-600" />;
  }
}

function getNoteTypeBadge(type: string) {
  switch (type) {
    case "positive": return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Positive</Badge>;
    case "warning": return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Warning</Badge>;
    case "complaint": return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Complaint</Badge>;
    default: return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">General</Badge>;
  }
}

export default function TraderScorecardDetail() {
  const { id: traderId } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [showNoteDialog, setShowNoteDialog] = useState(false);
  const [feedbackData, setFeedbackData] = useState({
    attitudeRating: 0,
    presentationRating: 0,
    rulesRating: 0,
    overallQualityRating: 0,
    produceRating: 0,
    comment: "",
  });
  const [noteData, setNoteData] = useState({
    noteType: "general",
    content: "",
  });

  const { data: trader, isLoading: traderLoading } = useQuery<Trader>({
    queryKey: ["/api/traders", traderId],
    queryFn: async () => {
      const res = await fetch(`/api/traders/${traderId}`);
      return res.json();
    },
    enabled: !!traderId,
  });

  const { data: summary, isLoading: summaryLoading } = useQuery<{
    attendance: { total: number; onTime: number; late: number; noShow: number; rate: number; punctualityRate: number };
    compliance: { total: number; approved: number; expired: number; rate: number };
    feedback: { count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number };
    overallScore: number;
  }>({
    queryKey: ["/api/scorecard-summary/trader", traderId],
    queryFn: async () => {
      const res = await fetch(`/api/scorecard-summary/trader/${traderId}`);
      return res.json();
    },
    enabled: !!traderId,
  });

  const { data: feedbackList = [] } = useQuery<ScorecardFeedback[]>({
    queryKey: ["/api/scorecard-feedback/trader", traderId],
    queryFn: async () => {
      const res = await fetch(`/api/scorecard-feedback/trader/${traderId}`);
      return res.json();
    },
    enabled: !!traderId,
  });

  const { data: notes = [] } = useQuery<ScorecardNote[]>({
    queryKey: ["/api/scorecard-notes/trader", traderId],
    queryFn: async () => {
      const res = await fetch(`/api/scorecard-notes/trader/${traderId}`);
      return res.json();
    },
    enabled: !!traderId,
  });

  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
    queryFn: async () => {
      const res = await fetch("/api/markets");
      return res.json();
    },
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/scorecard-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to submit feedback");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scorecard-feedback/trader", traderId] });
      queryClient.invalidateQueries({ queryKey: ["/api/scorecard-summary/trader", traderId] });
      queryClient.invalidateQueries({ queryKey: ["/api/scorecard-feedback"] });
      toast({ title: "Feedback Submitted", description: "Your rating has been recorded" });
      setShowFeedbackDialog(false);
      setFeedbackData({ attitudeRating: 0, presentationRating: 0, rulesRating: 0, overallQualityRating: 0, produceRating: 0, comment: "" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const submitNoteMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/scorecard-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to add note");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scorecard-notes/trader", traderId] });
      toast({ title: "Note Added", description: "Your note has been saved to the scorecard" });
      setShowNoteDialog(false);
      setNoteData({ noteType: "general", content: "" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      const res = await fetch(`/api/scorecard-notes/${noteId}`, { method: "DELETE" });
      await throwIfFetchFailed(res, "Failed to delete note");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scorecard-notes/trader", traderId] });
      toast({ title: "Note Deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmitFeedback = () => {
    const hasRating = feedbackData.attitudeRating > 0 || feedbackData.presentationRating > 0 || feedbackData.rulesRating > 0 || feedbackData.overallQualityRating > 0 || feedbackData.produceRating > 0;
    if (!hasRating && !feedbackData.comment.trim()) {
      toast({ title: "Error", description: "Please provide at least one rating or comment", variant: "destructive" });
      return;
    }
    submitFeedbackMutation.mutate({
      traderId,
      submittedBy: "Organiser",
      submitterRole: "organiser",
      attitudeRating: feedbackData.attitudeRating || undefined,
      presentationRating: feedbackData.presentationRating || undefined,
      rulesRating: feedbackData.rulesRating || undefined,
      overallQualityRating: feedbackData.overallQualityRating || undefined,
      produceRating: feedbackData.produceRating || undefined,
      comment: feedbackData.comment.trim() || undefined,
    });
  };

  const handleSubmitNote = () => {
    if (!noteData.content.trim()) {
      toast({ title: "Error", description: "Please enter a note", variant: "destructive" });
      return;
    }
    submitNoteMutation.mutate({
      traderId,
      authorName: user?.name || "Organiser",
      noteType: noteData.noteType,
      content: noteData.content.trim(),
    });
  };

  const getMarketName = (marketId: string | null) => {
    if (!marketId) return "General";
    const market = markets.find(m => m.id === marketId);
    return market ? market.name : "Unknown Market";
  };

  function getScoreColor(score: number): string {
    if (score >= 4) return "text-emerald-600";
    if (score >= 3) return "text-amber-600";
    if (score >= 1) return "text-red-600";
    return "text-slate-400";
  }

  if (traderLoading || summaryLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  if (!trader || !summary) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12 text-muted-foreground">Trader not found</div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/organiser/scorecards">
            <Button variant="ghost" size="icon" aria-label="Go back" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-slate-100 font-semibold text-slate-700">
                  {trader.businessName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold text-slate-900" data-testid="text-trader-name">{trader.businessName}</h1>
                <p className="text-slate-500">{trader.contactName}</p>
              </div>
            </div>
          </div>
          <div className="text-center">
            <p className={`text-4xl font-bold ${getScoreColor(summary.overallScore)}`} data-testid="text-overall-score">
              {summary.overallScore > 0 ? summary.overallScore.toFixed(1) : "-"}
            </p>
            <p className="text-xs text-slate-500 uppercase tracking-wider">Overall Score</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-600" />
                Attendance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary.attendance.total > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-end gap-2">
                    <p className={`text-3xl font-bold ${summary.attendance.rate >= 80 ? "text-emerald-600" : summary.attendance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>
                      {summary.attendance.rate}%
                    </p>
                    <p className="text-sm text-slate-500 pb-1">attendance rate</p>
                  </div>
                  <Progress value={summary.attendance.rate} className="h-2" />
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <p className="font-semibold text-emerald-600">{summary.attendance.onTime}</p>
                      <p className="text-slate-500">On Time</p>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-600">{summary.attendance.late}</p>
                      <p className="text-slate-500">Late</p>
                    </div>
                    <div>
                      <p className="font-semibold text-red-600">{summary.attendance.noShow}</p>
                      <p className="text-slate-500">No Show</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-4">No attendance data yet</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4 text-violet-600" />
                Document Compliance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary.compliance.total > 0 ? (
                <div className="space-y-3">
                  <div className="flex items-end gap-2">
                    <p className={`text-3xl font-bold ${summary.compliance.rate >= 80 ? "text-emerald-600" : summary.compliance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>
                      {summary.compliance.rate}%
                    </p>
                    <p className="text-sm text-slate-500 pb-1">approved</p>
                  </div>
                  <Progress value={summary.compliance.rate} className="h-2" />
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <p className="font-semibold text-emerald-600">{summary.compliance.approved}</p>
                      <p className="text-slate-500">Approved</p>
                    </div>
                    <div>
                      <p className="font-semibold text-red-600">{summary.compliance.expired}</p>
                      <p className="text-slate-500">Expired</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-600">{summary.compliance.total}</p>
                      <p className="text-slate-500">Total</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-4">No documents uploaded</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />
                Feedback Ratings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary.feedback.count > 0 ? (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Attitude</span>
                      <DisplayStars rating={summary.feedback.avgAttitude} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Presentation</span>
                      <DisplayStars rating={summary.feedback.avgPresentation} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Market Rules</span>
                      <DisplayStars rating={summary.feedback.avgRules} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Overall Quality</span>
                      <DisplayStars rating={summary.feedback.avgOverallQuality} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Produce</span>
                      <DisplayStars rating={summary.feedback.avgProduce} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">{summary.feedback.count} review{summary.feedback.count !== 1 ? 's' : ''} total</p>
                </div>
              ) : (
                <p className="text-sm text-slate-400 py-4">No feedback yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-3">
          <Button
            className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
            onClick={() => setShowFeedbackDialog(true)}
            data-testid="button-add-feedback"
          >
            <Star className="h-4 w-4 mr-2" />
            Add Rating
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowNoteDialog(true)}
            data-testid="button-add-note"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Note
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-0 shadow-lg shadow-slate-200/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-violet-600" />
                Feedback History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {feedbackList.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No feedback has been submitted yet</p>
              ) : (
                <div className="space-y-4">
                  {feedbackList.map((fb) => (
                    <div key={fb.id} className="border rounded-lg p-3 space-y-2" data-testid={`feedback-item-${fb.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {fb.submitterRole === "organiser" ? "Organiser" : "Market Manager"}
                          </Badge>
                          <span className="text-sm font-medium text-slate-700">{fb.submittedBy}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3 w-3" />
                          {new Date(fb.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                      {fb.marketId && (
                        <p className="text-xs text-slate-500">Market: {getMarketName(fb.marketId)}</p>
                      )}
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {fb.attitudeRating && (
                          <div>
                            <span className="text-slate-500">Attitude</span>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-3 w-3 ${s <= fb.attitudeRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                              ))}
                            </div>
                          </div>
                        )}
                        {fb.presentationRating && (
                          <div>
                            <span className="text-slate-500">Presentation</span>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-3 w-3 ${s <= fb.presentationRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                              ))}
                            </div>
                          </div>
                        )}
                        {fb.rulesRating && (
                          <div>
                            <span className="text-slate-500">Rules</span>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-3 w-3 ${s <= fb.rulesRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                              ))}
                            </div>
                          </div>
                        )}
                        {fb.overallQualityRating && (
                          <div>
                            <span className="text-slate-500">Overall Quality</span>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-3 w-3 ${s <= fb.overallQualityRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                              ))}
                            </div>
                          </div>
                        )}
                        {fb.produceRating && (
                          <div>
                            <span className="text-slate-500">Produce</span>
                            <div className="flex gap-0.5 mt-0.5">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-3 w-3 ${s <= fb.produceRating! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {fb.comment && (
                        <p className="text-sm text-slate-600 italic">"{fb.comment}"</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Flag className="h-5 w-5 text-blue-600" />
                Notes & Flags
              </CardTitle>
            </CardHeader>
            <CardContent>
              {notes.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No notes have been added yet</p>
              ) : (
                <div className="space-y-3">
                  {notes.map((note) => (
                    <div key={note.id} className="border rounded-lg p-3 space-y-2" data-testid={`note-item-${note.id}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getNoteTypeIcon(note.noteType)}
                          {getNoteTypeBadge(note.noteType)}
                          <span className="text-sm text-slate-600">by {note.authorName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">
                            {new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-slate-400 hover:text-red-600"
                            onClick={() => deleteNoteMutation.mutate(note.id)}
                            data-testid={`button-delete-note-${note.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700">{note.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rate Trader</DialogTitle>
            <DialogDescription>
              Add your rating for {trader.businessName}. All ratings are optional.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Attitude / Professionalism</Label>
              <StarRating value={feedbackData.attitudeRating} onChange={(v) => setFeedbackData(d => ({ ...d, attitudeRating: v }))} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Stall Presentation</Label>
              <StarRating value={feedbackData.presentationRating} onChange={(v) => setFeedbackData(d => ({ ...d, presentationRating: v }))} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Following Market Rules</Label>
              <StarRating value={feedbackData.rulesRating} onChange={(v) => setFeedbackData(d => ({ ...d, rulesRating: v }))} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Overall Quality</Label>
              <StarRating value={feedbackData.overallQualityRating} onChange={(v) => setFeedbackData(d => ({ ...d, overallQualityRating: v }))} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Produce</Label>
              <StarRating value={feedbackData.produceRating} onChange={(v) => setFeedbackData(d => ({ ...d, produceRating: v }))} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Comment (optional)</Label>
              <Textarea
                placeholder="Any additional notes..."
                value={feedbackData.comment}
                onChange={(e) => setFeedbackData(d => ({ ...d, comment: e.target.value }))}
                rows={3}
                data-testid="input-organiser-feedback-comment"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowFeedbackDialog(false)}>Cancel</Button>
              <Button
                onClick={handleSubmitFeedback}
                disabled={submitFeedbackMutation.isPending}
                className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                data-testid="button-submit-organiser-feedback"
              >
                {submitFeedbackMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Submit Rating
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showNoteDialog} onOpenChange={setShowNoteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Note</DialogTitle>
            <DialogDescription>
              Add a note or flag to {trader.businessName}'s scorecard.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Type</Label>
              <Select value={noteData.noteType} onValueChange={(v) => setNoteData(d => ({ ...d, noteType: v }))}>
                <SelectTrigger data-testid="select-note-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General Note</SelectItem>
                  <SelectItem value="positive">Positive Feedback</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="complaint">Complaint</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Note</Label>
              <Textarea
                placeholder="Enter your note..."
                value={noteData.content}
                onChange={(e) => setNoteData(d => ({ ...d, content: e.target.value }))}
                rows={4}
                data-testid="input-note-content"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowNoteDialog(false)}>Cancel</Button>
              <Button
                onClick={handleSubmitNote}
                disabled={submitNoteMutation.isPending}
                data-testid="button-submit-note"
              >
                {submitNoteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Add Note
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
