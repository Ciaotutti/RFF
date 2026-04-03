import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Star, UserCheck, Shield, MessageSquarePlus, Flag, Plus, Clock, Trash2, Loader2
} from "lucide-react";
import { useTraderDetail } from "./TraderDetailContext";
import { ScorecardDisplayStars, getScorecardScoreColor, getScorecardNoteTypeIcon, getScorecardNoteTypeBadge } from "./constants";

export default function ScorecardSection() {
  const {
    scorecardSummary, scorecardFeedbackList, scorecardNotes,
    setShowScorecardFeedbackDialog, setShowScorecardNoteDialog,
    handleDeleteScorecardNote, deletingScorecardNote,
    getScorecardMarketName,
  } = useTraderDetail();

  if (!scorecardSummary) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-sm text-muted-foreground text-center">No scorecard data available yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`text-3xl font-bold ${getScorecardScoreColor(scorecardSummary.overallScore)}`} data-testid="text-scorecard-overall-score">
            {scorecardSummary.overallScore > 0 ? scorecardSummary.overallScore.toFixed(1) : "-"}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">Overall Score</p>
            <p className="text-xs text-slate-500">out of 5.0</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            size="sm"
            className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
            onClick={() => setShowScorecardFeedbackDialog(true)}
            data-testid="button-scorecard-add-feedback"
          >
            <Star className="h-4 w-4 mr-2" />
            Add Rating
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowScorecardNoteDialog(true)}
            data-testid="button-scorecard-add-note"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Note
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-blue-600 shrink-0" />
              <span className="truncate">Attendance</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scorecardSummary.attendance.total > 0 ? (
              <div className="space-y-3">
                <div className="flex items-end gap-1 flex-wrap">
                  <p className={`text-2xl sm:text-3xl font-bold ${scorecardSummary.attendance.rate >= 80 ? "text-emerald-600" : scorecardSummary.attendance.rate >= 60 ? "text-amber-600" : "text-red-600"}`} data-testid="text-scorecard-attendance-rate">
                    {scorecardSummary.attendance.rate}%
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 pb-1">attendance rate</p>
                </div>
                <Progress value={scorecardSummary.attendance.rate} className="h-2" />
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <p className="font-semibold text-emerald-600" data-testid="text-scorecard-ontime">{scorecardSummary.attendance.onTime}</p>
                    <p className="text-slate-500">On Time</p>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-600" data-testid="text-scorecard-late">{scorecardSummary.attendance.late}</p>
                    <p className="text-slate-500">Late</p>
                  </div>
                  <div>
                    <p className="font-semibold text-red-600" data-testid="text-scorecard-noshow">{scorecardSummary.attendance.noShow}</p>
                    <p className="text-slate-500">No Show</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-4">No attendance data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Shield className="h-4 w-4 text-violet-600 shrink-0" />
              <span className="truncate">Document Compliance</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scorecardSummary.compliance.total > 0 ? (
              <div className="space-y-3">
                <div className="flex items-end gap-1 flex-wrap">
                  <p className={`text-2xl sm:text-3xl font-bold ${scorecardSummary.compliance.rate >= 80 ? "text-emerald-600" : scorecardSummary.compliance.rate >= 60 ? "text-amber-600" : "text-red-600"}`} data-testid="text-scorecard-compliance-rate">
                    {scorecardSummary.compliance.rate}%
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 pb-1">approved</p>
                </div>
                <Progress value={scorecardSummary.compliance.rate} className="h-2" />
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <p className="font-semibold text-emerald-600">{scorecardSummary.compliance.approved}</p>
                    <p className="text-slate-500">Approved</p>
                  </div>
                  <div>
                    <p className="font-semibold text-red-600">{scorecardSummary.compliance.expired}</p>
                    <p className="text-slate-500">Expired</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-600">{scorecardSummary.compliance.total}</p>
                    <p className="text-slate-500">Total</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-4">No documents uploaded</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg shadow-slate-200/50 overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-500 shrink-0" />
              <span className="truncate">Feedback Ratings</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scorecardSummary.feedback.count > 0 ? (
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Attitude</span>
                    <ScorecardDisplayStars rating={scorecardSummary.feedback.avgAttitude} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Presentation</span>
                    <ScorecardDisplayStars rating={scorecardSummary.feedback.avgPresentation} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Market Rules</span>
                    <ScorecardDisplayStars rating={scorecardSummary.feedback.avgRules} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Overall Quality</span>
                    <ScorecardDisplayStars rating={scorecardSummary.feedback.avgOverallQuality} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Produce</span>
                    <ScorecardDisplayStars rating={scorecardSummary.feedback.avgProduce} />
                  </div>
                </div>
                <p className="text-xs text-slate-400">{scorecardSummary.feedback.count} review{scorecardSummary.feedback.count !== 1 ? 's' : ''} total</p>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-4">No feedback yet</p>
            )}
          </CardContent>
        </Card>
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
            {scorecardFeedbackList.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No feedback has been submitted yet</p>
            ) : (
              <div className="space-y-4">
                {scorecardFeedbackList.map((fb) => (
                  <div key={fb.id} className="border rounded-lg p-3 space-y-2" data-testid={`scorecard-feedback-item-${fb.id}`}>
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
                      <p className="text-xs text-slate-500">Market: {getScorecardMarketName(fb.marketId)}</p>
                    )}
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {[
                        { label: 'Attitude', value: fb.attitudeRating },
                        { label: 'Presentation', value: fb.presentationRating },
                        { label: 'Rules', value: fb.rulesRating },
                        { label: 'Overall Quality', value: fb.overallQualityRating },
                        { label: 'Produce', value: fb.produceRating },
                      ].filter(r => r.value).map(({ label, value }) => (
                        <div key={label}>
                          <span className="text-slate-500">{label}</span>
                          <div className="flex gap-0.5 mt-0.5">
                            {[1,2,3,4,5].map(s => (
                              <Star key={s} className={`h-3 w-3 ${s <= value! ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                            ))}
                          </div>
                        </div>
                      ))}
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
            {scorecardNotes.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No notes have been added yet</p>
            ) : (
              <div className="space-y-3">
                {scorecardNotes.map((note) => (
                  <div key={note.id} className="border rounded-lg p-3 space-y-2" data-testid={`scorecard-note-item-${note.id}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getScorecardNoteTypeIcon(note.noteType)}
                        {getScorecardNoteTypeBadge(note.noteType)}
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
                          onClick={() => handleDeleteScorecardNote(note.id)}
                          disabled={deletingScorecardNote === note.id}
                          data-testid={`button-scorecard-delete-note-${note.id}`}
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
    </>
  );
}
