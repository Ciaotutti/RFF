import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Plus, Send, Loader2, CheckCircle2, XCircle, Upload, Calendar,
  Camera, MessageSquare, Image, Star, Save
} from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { useTraderDetail } from "./TraderDetailContext";
import { DOCUMENT_TYPE_LABELS, ScorecardStarRating } from "./constants";

export default function TraderDialogs() {
  const ctx = useTraderDetail();

  return (
    <>
      <MessageDialog ctx={ctx} />
      <NoteDialog ctx={ctx} />
      <ReviewDialog ctx={ctx} />
      <UploadDialog ctx={ctx} />
      <BookingSummaryDialog ctx={ctx} />
      <ScorecardFeedbackDialog ctx={ctx} />
      <ScorecardNoteDialog ctx={ctx} />
      <IssuePhotoDialog ctx={ctx} />
      <FullSizePhotoDialog ctx={ctx} />
    </>
  );
}

function MessageDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  const {
    trader, messageDialogOpen, setMessageDialogOpen,
    conversationThreads, selectedThreadId, setSelectedThreadId,
    threadMessages, setThreadMessages, loadingThreads, loadingMessages,
    isNewThread, setIsNewThread, messageSubject, setMessageSubject,
    messageContent, setMessageContent, replyContent, setReplyContent,
    sendingMessage, messagesEndRef,
    handleSendNewMessage, handleSendReply,
  } = ctx;

  return (
    <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Messages with {trader.businessName}</DialogTitle>
          <DialogDescription>View conversation history or start a new subject.</DialogDescription>
        </DialogHeader>
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex items-center gap-2">
            {!isNewThread ? (
              <>
                <div className="flex-1">
                  <Select
                    value={selectedThreadId || ""}
                    onValueChange={(value) => { setSelectedThreadId(value); setIsNewThread(false); }}
                  >
                    <SelectTrigger data-testid="select-thread-subject">
                      <SelectValue placeholder={loadingThreads ? "Loading conversations..." : conversationThreads.length > 0 ? "Select a conversation..." : "No conversations yet"} />
                    </SelectTrigger>
                    <SelectContent>
                      {conversationThreads.map((thread) => (
                        <SelectItem key={thread.id} value={thread.id} data-testid={`thread-option-${thread.id}`}>
                          <div className="flex items-center gap-2">
                            <span>{thread.subject}</span>
                            {thread.organiserUnreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs px-1.5 py-0">{thread.organiserUnreadCount}</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="outline" size="sm" onClick={() => { setIsNewThread(true); setSelectedThreadId(null); setThreadMessages([]); }} data-testid="button-new-thread">
                  <Plus className="h-4 w-4 mr-1" /> New Subject
                </Button>
              </>
            ) : (
              <>
                <div className="flex-1">
                  <Input placeholder="Enter new subject..." value={messageSubject} onChange={(e) => setMessageSubject(e.target.value)} data-testid="input-message-subject" />
                </div>
                {conversationThreads.length > 0 && (
                  <Button variant="outline" size="sm" onClick={() => { setIsNewThread(false); setMessageSubject(""); setMessageContent(""); }} data-testid="button-back-to-threads">
                    Back
                  </Button>
                )}
              </>
            )}
          </div>

          {isNewThread ? (
            <div className="flex flex-col gap-3">
              <div className="space-y-2">
                <Label htmlFor="content">Message</Label>
                <Textarea id="content" placeholder="Type your message here..." rows={5} value={messageContent} onChange={(e) => setMessageContent(e.target.value)} data-testid="input-message-content" />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleSendNewMessage} disabled={sendingMessage || !messageSubject.trim() || !messageContent.trim()} data-testid="button-send-message">
                  {sendingMessage ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Send Message
                </Button>
              </div>
            </div>
          ) : selectedThreadId ? (
            <div className="flex flex-col gap-3 flex-1 overflow-hidden">
              <ScrollArea className="flex-1 border rounded-lg p-4" style={{ maxHeight: '350px' }}>
                {loadingMessages ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : threadMessages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No messages in this thread yet.</p>
                ) : (
                  <div className="space-y-3">
                    {threadMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex flex-col max-w-[80%] rounded-lg px-3 py-2",
                          msg.senderType === 'organiser' ? "ml-auto bg-primary text-primary-foreground" : "mr-auto bg-muted"
                        )}
                        data-testid={`message-bubble-${msg.id}`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        <span className={cn("text-xs mt-1", msg.senderType === 'organiser' ? "text-primary-foreground/70" : "text-muted-foreground")}>
                          {msg.senderType === 'organiser' ? 'You' : trader.businessName} · {new Date(msg.createdAt).toLocaleString("en-GB", { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>
              <div className="flex items-end gap-2">
                <Textarea
                  placeholder="Type a reply..." rows={2} value={replyContent} onChange={(e) => setReplyContent(e.target.value)} className="flex-1"
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendReply(); } }}
                  data-testid="input-reply-content"
                />
                <Button onClick={handleSendReply} disabled={sendingMessage || !replyContent.trim()} size="icon" data-testid="button-send-reply">
                  {sendingMessage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <MessageSquare className="h-10 w-10 mb-3" />
              {conversationThreads.length > 0 ? (
                <p className="text-sm">Select a conversation above or start a new subject.</p>
              ) : (
                <>
                  <p className="text-sm mb-3">No conversations with this trader yet.</p>
                  <Button variant="outline" size="sm" onClick={() => setIsNewThread(true)} data-testid="button-start-first-thread">
                    <Plus className="h-4 w-4 mr-1" /> Start a Conversation
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NoteDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.noteDialogOpen} onOpenChange={ctx.setNoteDialogOpen}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Add Note</DialogTitle>
          <DialogDescription>Add an internal note about this trader. Only organisers and market managers can see these notes.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" placeholder="Enter your note..." rows={4} value={ctx.noteContent} onChange={(e) => ctx.setNoteContent(e.target.value)} data-testid="input-note-content" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => ctx.setNoteDialogOpen(false)} data-testid="button-cancel-note">Cancel</Button>
          <Button onClick={ctx.handleSaveNote} disabled={ctx.savingNote || !ctx.noteContent.trim()} data-testid="button-save-note">
            {ctx.savingNote ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
            Save Note
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.reviewDialogOpen} onOpenChange={ctx.setReviewDialogOpen}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{ctx.reviewStatus === 'approved' ? 'Approve Document' : 'Reject Document'}</DialogTitle>
          <DialogDescription>
            {ctx.selectedDocForReview && (() => {
              const label = DOCUMENT_TYPE_LABELS[ctx.selectedDocForReview.documentType] ||
                ctx.selectedDocForReview.documentType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
              return ctx.reviewStatus === 'approved'
                ? `Approve the ${label} document.`
                : `Reject the ${label} document. Please provide a reason.`;
            })()}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reviewNotes">{ctx.reviewStatus === 'approved' ? 'Notes (optional)' : 'Reason for rejection'}</Label>
            <Textarea
              id="reviewNotes"
              placeholder={ctx.reviewStatus === 'approved' ? 'Optional notes...' : 'Please explain why this document was rejected...'}
              rows={3} value={ctx.reviewNotes} onChange={(e) => ctx.setReviewNotes(e.target.value)} data-testid="input-review-notes"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => ctx.setReviewDialogOpen(false)} data-testid="button-cancel-review">Cancel</Button>
          <Button
            onClick={ctx.handleReviewSubmit}
            disabled={ctx.reviewingDocId !== null || (ctx.reviewStatus === 'rejected' && !ctx.reviewNotes.trim())}
            variant={ctx.reviewStatus === 'approved' ? 'default' : 'destructive'}
            data-testid="button-submit-review"
          >
            {ctx.reviewingDocId ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : ctx.reviewStatus === 'approved' ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
            {ctx.reviewStatus === 'approved' ? 'Approve' : 'Reject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UploadDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  const docLabel = DOCUMENT_TYPE_LABELS[ctx.uploadDocType] || ctx.uploadDocType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return (
    <Dialog open={ctx.uploadDialogOpen} onOpenChange={(open) => { ctx.setUploadDialogOpen(open); if (!open) { ctx.setUploadFile(null); ctx.setUploadExpiryDate(""); } }}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            {ctx.isReplacing ? 'Replace' : 'Upload'} {docLabel}
          </DialogTitle>
          <DialogDescription>
            {ctx.isReplacing
              ? 'Select a new file to replace the existing document. The document will be automatically approved.'
              : 'Upload a document on behalf of the trader. The document will be automatically approved.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label htmlFor="upload-file">File</Label>
            <Input id="upload-file" type="file" ref={ctx.uploadFileInputRef} accept=".pdf,.jpg,.jpeg,.png,.gif,.webp" onChange={(e) => { ctx.setUploadFile(e.target.files?.[0] || null); }} data-testid="organiser-upload-file-input" />
          </div>
          <div>
            <Label htmlFor="upload-expiry">Expiry Date (optional)</Label>
            <DatePicker id="upload-expiry" value={ctx.uploadExpiryDate} onChange={(e) => ctx.setUploadExpiryDate(e.target.value)} data-testid="organiser-upload-expiry-date" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => ctx.setUploadDialogOpen(false)} data-testid="button-cancel-upload">Cancel</Button>
          <Button onClick={ctx.handleDocumentUpload} disabled={!ctx.uploadFile || ctx.isUploading} data-testid="button-submit-upload">
            {ctx.isUploading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Uploading...</> : <><Upload className="h-4 w-4 mr-2" />{ctx.isReplacing ? 'Replace' : 'Upload'}</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BookingSummaryDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.bookingSummaryDialogOpen} onOpenChange={(open) => { ctx.setBookingSummaryDialogOpen(open); if (!open) { ctx.setSummaryPreview(null); ctx.setSummaryStartDate(''); ctx.setSummaryEndDate(''); } }}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Send Booking Summary</DialogTitle>
          <DialogDescription>Select a date range to send {ctx.trader.businessName} a summary of all their confirmed bookings for that period.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="summaryStartDate">From</Label>
              <DatePicker id="summaryStartDate" value={ctx.summaryStartDate} onChange={(e) => { ctx.setSummaryStartDate(e.target.value); ctx.setSummaryPreview(null); }} data-testid="input-summary-start-date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summaryEndDate">To</Label>
              <DatePicker id="summaryEndDate" value={ctx.summaryEndDate} onChange={(e) => { ctx.setSummaryEndDate(e.target.value); ctx.setSummaryPreview(null); }} data-testid="input-summary-end-date" />
            </div>
          </div>
          {ctx.summaryStartDate && ctx.summaryEndDate && ctx.summaryStartDate > ctx.summaryEndDate && (
            <p className="text-sm text-destructive">The 'From' date must be before the 'To' date.</p>
          )}
          {ctx.summaryStartDate && ctx.summaryEndDate && ctx.summaryStartDate <= ctx.summaryEndDate && (
            <Button variant="outline" onClick={ctx.handlePreviewBookingSummary} disabled={ctx.loadingPreview} className="w-full" data-testid="button-preview-summary">
              {ctx.loadingPreview ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Calendar className="h-4 w-4 mr-2" />}
              Preview Bookings
            </Button>
          )}
          {ctx.summaryPreview && (
            <div className="border rounded-lg p-4 bg-muted/30 max-h-[300px] overflow-y-auto">
              <p className="text-sm font-semibold mb-2">{ctx.summaryPreview.totalBookings} booking{ctx.summaryPreview.totalBookings !== 1 ? 's' : ''} found</p>
              {ctx.summaryPreview.totalBookings === 0 ? (
                <p className="text-sm text-muted-foreground">No confirmed bookings in this date range.</p>
              ) : (
                <div className="space-y-3">
                  {ctx.summaryPreview.bookings.map((booking: any, idx: number) => (
                    <div key={idx} className="border-l-2 border-primary/30 pl-3 py-1">
                      <p className="text-sm font-medium">{booking.marketName}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(booking.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                        {booking.endDate && ` - ${new Date(booking.endDate + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}`}
                      </p>
                      <p className="text-xs text-muted-foreground">{booking.location} | {booking.startTime} - {booking.endTime}</p>
                      {booking.stallNumber && <p className="text-xs text-muted-foreground">Stall: {booking.stallNumber}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => ctx.setBookingSummaryDialogOpen(false)} data-testid="button-cancel-summary">Cancel</Button>
          <Button
            onClick={ctx.handleSendBookingSummary}
            disabled={ctx.sendingSummary || !ctx.summaryStartDate || !ctx.summaryEndDate || ctx.summaryStartDate > ctx.summaryEndDate || (ctx.summaryPreview !== null && ctx.summaryPreview.totalBookings === 0)}
            data-testid="button-send-summary"
          >
            {ctx.sendingSummary ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
            Send Summary
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ScorecardFeedbackDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.showScorecardFeedbackDialog} onOpenChange={ctx.setShowScorecardFeedbackDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rate Trader</DialogTitle>
          <DialogDescription>Add your rating for {ctx.trader.businessName}. All ratings are optional.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          {[
            { label: "Attitude / Professionalism", key: "attitudeRating" },
            { label: "Stall Presentation", key: "presentationRating" },
            { label: "Following Market Rules", key: "rulesRating" },
            { label: "Overall Quality", key: "overallQualityRating" },
            { label: "Produce", key: "produceRating" },
          ].map(({ label, key }) => (
            <div key={key} className="space-y-2">
              <Label className="text-sm font-medium">{label}</Label>
              <ScorecardStarRating
                value={(ctx.scorecardFeedbackData as any)[key]}
                onChange={(v) => ctx.setScorecardFeedbackData(d => ({ ...d, [key]: v }))}
              />
            </div>
          ))}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Comment (optional)</Label>
            <Textarea
              placeholder="Any additional notes..." value={ctx.scorecardFeedbackData.comment}
              onChange={(e) => ctx.setScorecardFeedbackData(d => ({ ...d, comment: e.target.value }))}
              rows={3} data-testid="input-scorecard-feedback-comment"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => ctx.setShowScorecardFeedbackDialog(false)}>Cancel</Button>
            <Button
              onClick={ctx.handleSubmitScorecardFeedback} disabled={ctx.submittingScorecardFeedback}
              className="bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
              data-testid="button-submit-scorecard-feedback"
            >
              {ctx.submittingScorecardFeedback && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Submit Rating
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScorecardNoteDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.showScorecardNoteDialog} onOpenChange={ctx.setShowScorecardNoteDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Note</DialogTitle>
          <DialogDescription>Add a note or flag to {ctx.trader.businessName}'s scorecard.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Type</Label>
            <Select value={ctx.scorecardNoteData.noteType} onValueChange={(v) => ctx.setScorecardNoteData(d => ({ ...d, noteType: v }))}>
              <SelectTrigger data-testid="select-scorecard-note-type"><SelectValue /></SelectTrigger>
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
            <Textarea placeholder="Enter your note..." value={ctx.scorecardNoteData.content} onChange={(e) => ctx.setScorecardNoteData(d => ({ ...d, content: e.target.value }))} rows={4} data-testid="input-scorecard-note-content" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => ctx.setShowScorecardNoteDialog(false)}>Cancel</Button>
            <Button onClick={ctx.handleSubmitScorecardNote} disabled={ctx.submittingScorecardNote} data-testid="button-submit-scorecard-note">
              {ctx.submittingScorecardNote && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Add Note
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function IssuePhotoDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={ctx.issuePhotoDialogOpen} onOpenChange={ctx.setIssuePhotoDialogOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Attach Issue Photos
          </DialogTitle>
          <DialogDescription>Upload photos to document issues for {ctx.trader.businessName}'s record.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {ctx.issuePhotoNoteId && (
            <p className="text-xs text-muted-foreground bg-muted p-2 rounded">Attaching to note: {ctx.issuePhotoNoteId.slice(0, 8)}...</p>
          )}
          {ctx.issuePhotoScorecardNoteId && (
            <p className="text-xs text-muted-foreground bg-muted p-2 rounded">Attaching to scorecard note: {ctx.issuePhotoScorecardNoteId.slice(0, 8)}...</p>
          )}
          {!ctx.issuePhotoNoteId && !ctx.issuePhotoScorecardNoteId && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Link to (optional)</Label>
              <Select
                value={ctx.issuePhotoNoteId || ctx.issuePhotoScorecardNoteId || "standalone"}
                onValueChange={(v) => {
                  if (v === "standalone") { ctx.setIssuePhotoNoteId(""); ctx.setIssuePhotoScorecardNoteId(""); }
                  else if (ctx.traderNotes.find(n => n.id === v)) { ctx.setIssuePhotoNoteId(v); ctx.setIssuePhotoScorecardNoteId(""); }
                  else if (ctx.scorecardNotes.find(n => n.id === v)) { ctx.setIssuePhotoScorecardNoteId(v); ctx.setIssuePhotoNoteId(""); }
                }}
              >
                <SelectTrigger data-testid="select-photo-link"><SelectValue placeholder="Standalone photo" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="standalone">Standalone (no link)</SelectItem>
                  {ctx.traderNotes.slice(0, 10).map(n => (
                    <SelectItem key={n.id} value={n.id}>Note: {n.content.slice(0, 40)}...</SelectItem>
                  ))}
                  {ctx.scorecardNotes.slice(0, 10).map(n => (
                    <SelectItem key={n.id} value={n.id}>Scorecard: {n.content.slice(0, 40)}...</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Photos (max 3)</Label>
            <input
              ref={ctx.issuePhotoInputRef} type="file" accept="image/*" multiple
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 3) { e.target.value = ""; return; }
                ctx.setIssuePhotoFiles(files);
                ctx.setIssuePhotoCaptions(files.map(() => ""));
              }}
              className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              data-testid="input-issue-photos"
            />
          </div>
          {ctx.issuePhotoFiles.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Captions (optional)</Label>
              {ctx.issuePhotoFiles.map((file, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Image className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground truncate max-w-[100px]">{file.name}</span>
                  <Input
                    placeholder="Caption..." value={ctx.issuePhotoCaptions[i] || ""}
                    onChange={(e) => { const updated = [...ctx.issuePhotoCaptions]; updated[i] = e.target.value; ctx.setIssuePhotoCaptions(updated); }}
                    className="flex-1 h-8 text-xs" data-testid={`input-photo-caption-${i}`}
                  />
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => ctx.setIssuePhotoDialogOpen(false)}>Cancel</Button>
            <Button onClick={ctx.handleUploadIssuePhotos} disabled={ctx.uploadingIssuePhotos || ctx.issuePhotoFiles.length === 0} data-testid="button-submit-issue-photos">
              {ctx.uploadingIssuePhotos && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Upload {ctx.issuePhotoFiles.length > 0 ? `${ctx.issuePhotoFiles.length} Photo(s)` : ''}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FullSizePhotoDialog({ ctx }: { ctx: ReturnType<typeof useTraderDetail> }) {
  return (
    <Dialog open={!!ctx.fullSizePhoto} onOpenChange={() => ctx.setFullSizePhoto(null)}>
      <DialogContent className="sm:max-w-3xl p-2">
        {ctx.fullSizePhoto && (
          <img src={ctx.fullSizePhoto} alt="Issue photo full size" className="w-full h-auto max-h-[80vh] object-contain rounded" data-testid="img-fullsize-photo" />
        )}
      </DialogContent>
    </Dialog>
  );
}
