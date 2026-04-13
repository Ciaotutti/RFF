import { safeUrl } from "@/lib/safeUrl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Calendar as CalendarIcon, Loader2, FileText, CheckCircle2, X, Lock, AlertTriangle,
  MessageSquare, Send, Upload, Download, Trash2, Map as MapIcon, MoreHorizontal
} from "lucide-react";
import type { Market, MarketCategory, DailySummary, CalendarEvent } from "@shared/schema";

export interface EventDialogsProps {
  user: { email?: string } | null;

  isCalendarEventOpen: boolean;
  setIsCalendarEventOpen: (v: boolean) => void;
  editingCalendarEvent: CalendarEvent | null;
  calEventTitle: string;
  setCalEventTitle: (v: string) => void;
  calEventDescription: string;
  setCalEventDescription: (v: string) => void;
  calEventStartDate: string;
  setCalEventStartDate: (v: string) => void;
  calEventEndDate: string;
  setCalEventEndDate: (v: string) => void;
  calEventVisibility: "everyone" | "organisers_only";
  setCalEventVisibility: (v: "everyone" | "organisers_only") => void;
  calEventRecurrence: "none" | "weekly" | "fortnightly" | "monthly";
  setCalEventRecurrence: (v: "none" | "weekly" | "fortnightly" | "monthly") => void;
  calEventRecurrenceEnd: string;
  setCalEventRecurrenceEnd: (v: string) => void;
  isCalEventSubmitting: boolean;
  resetCalEventForm: () => void;
  handleCalEventSubmit: (e: React.FormEvent) => Promise<void>;

  selectedCalEvent: (CalendarEvent & { occurrenceDate?: string; isOccurrence?: boolean }) | null;
  setSelectedCalEvent: (v: (CalendarEvent & { occurrenceDate?: string; isOccurrence?: boolean }) | null) => void;

  selectedSummary: { market: Market; summary: DailySummary } | null;
  setSelectedSummary: (v: { market: Market; summary: DailySummary } | null) => void;

  cancelDialogOpen: boolean;
  setCancelDialogOpen: (v: boolean) => void;
  marketToCancel: Market | null;
  cancelStep: 1 | 2 | 3 | 4;
  setCancelStep: (v: 1 | 2 | 3 | 4) => void;
  cancelPassword: string;
  setCancelPassword: (v: string) => void;
  cancelPasswordError: string;
  setCancelPasswordError: (v: string) => void;
  cancelReason: string;
  setCancelReason: (v: string) => void;
  cancelWantsMessage: boolean | null;
  setCancelWantsMessage: (v: boolean | null) => void;
  cancelMessageContent: string;
  setCancelMessageContent: (v: string) => void;
  isCancelling: boolean;
  handleCancelPasswordSubmit: () => Promise<void>;
  handleCancelSubmit: () => Promise<void>;

  repeatDialogOpen: boolean;
  setRepeatDialogOpen: (v: boolean) => void;
  marketToRepeat: Market | null;
  repeatStartDate: string;
  setRepeatStartDate: (v: string) => void;
  repeatEndDate: string;
  setRepeatEndDate: (v: string) => void;
  seriesMode: boolean;
  setSeriesMode: (v: boolean) => void;
  seriesDays: number[];
  setSeriesDays: React.Dispatch<React.SetStateAction<number[]>>;
  seriesEndDate: string;
  setSeriesEndDate: (v: string) => void;
  seriesProgress: { current: number; total: number; succeeded: number; failed: number } | null;
  isSubmitting: boolean;
  handleRepeatEvent: () => Promise<void>;
  generateSeriesGroups: (startDate: string, endDate: string, selectedDays: number[]) => { startDate: string; endDate: string | undefined }[];

  floorplanMarket: Market | null;
  setFloorplanMarket: (v: Market | null) => void;
  isFloorplanUploading: boolean;
  isFloorplanDeleting: boolean;
  floorplanFileRef: React.RefObject<HTMLInputElement | null>;
  handleFloorplanUpload: (file: File) => Promise<void>;
  handleFloorplanDelete: () => Promise<void>;
  getCategoryForMarket: (market: Market) => MarketCategory | undefined;
}

export default function EventDialogs(props: EventDialogsProps) {
  return (
    <>
      <CalendarEventDialog {...props} />
      <CalendarEventDetailDialog {...props} />
      <DailySummaryDialog {...props} />
      <CancelDialog {...props} />
      <RepeatDialog {...props} />
      <FloorplanDialog {...props} />
    </>
  );
}

function CalendarEventDialog(props: EventDialogsProps) {
  return (
    <Dialog open={props.isCalendarEventOpen} onOpenChange={(open) => { if (!open) { props.setIsCalendarEventOpen(false); props.resetCalEventForm(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{props.editingCalendarEvent ? 'Edit Calendar Event' : 'Add Calendar Event'}</DialogTitle>
          <DialogDescription>Add a non-market event to your calendar. Choose who can see it.</DialogDescription>
        </DialogHeader>
        <form onSubmit={props.handleCalEventSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="calEventTitle">Title</Label>
            <Input id="calEventTitle" value={props.calEventTitle} onChange={(e) => props.setCalEventTitle(e.target.value)} placeholder="e.g. Borough Market, Access Blocked, Bank Holiday" required data-testid="input-cal-event-title" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="calEventDescription">Description (optional)</Label>
            <Textarea id="calEventDescription" value={props.calEventDescription} onChange={(e) => props.setCalEventDescription(e.target.value)} placeholder="Add any useful details..." rows={3} data-testid="input-cal-event-description" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="calEventStartDate">Start Date</Label>
              <DatePicker id="calEventStartDate" value={props.calEventStartDate} onChange={(e) => { props.setCalEventStartDate(e.target.value); if (!props.calEventEndDate || props.calEventEndDate < e.target.value) props.setCalEventEndDate(e.target.value); }} required data-testid="input-cal-event-start-date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="calEventEndDate">End Date</Label>
              <DatePicker id="calEventEndDate" value={props.calEventEndDate} onChange={(e) => props.setCalEventEndDate(e.target.value)} min={props.calEventStartDate} required data-testid="input-cal-event-end-date" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select value={props.calEventVisibility} onValueChange={(v: "everyone" | "organisers_only") => props.setCalEventVisibility(v)}>
              <SelectTrigger data-testid="select-cal-event-visibility"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="everyone">Everyone (Organisers & Traders)</SelectItem>
                <SelectItem value="organisers_only">Organisers Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Repeat</Label>
            <Select value={props.calEventRecurrence} onValueChange={(v: "none" | "weekly" | "fortnightly" | "monthly") => props.setCalEventRecurrence(v)}>
              <SelectTrigger data-testid="select-cal-event-recurrence"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Does not repeat</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="fortnightly">Fortnightly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {props.calEventRecurrence !== 'none' && (
            <div className="space-y-2">
              <Label htmlFor="calEventRecurrenceEnd">Repeat Until</Label>
              <DatePicker id="calEventRecurrenceEnd" value={props.calEventRecurrenceEnd} onChange={(e) => props.setCalEventRecurrenceEnd(e.target.value)} min={props.calEventStartDate} data-testid="input-cal-event-recurrence-end" />
              <p className="text-xs text-muted-foreground">Leave blank to repeat indefinitely (up to 1 year)</p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { props.setIsCalendarEventOpen(false); props.resetCalEventForm(); }}>Cancel</Button>
            <Button type="submit" disabled={props.isCalEventSubmitting} data-testid="button-save-cal-event">
              {props.isCalEventSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : (props.editingCalendarEvent ? 'Update Event' : 'Add Event')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CalendarEventDetailDialog(props: EventDialogsProps) {
  return (
    <Dialog open={!!props.selectedCalEvent} onOpenChange={(open) => { if (!open) props.setSelectedCalEvent(null); }}>
      <DialogContent className="max-w-md">
        {props.selectedCalEvent && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-amber-500" />
                {props.selectedCalEvent.title}
              </DialogTitle>
              <DialogDescription>
                {props.selectedCalEvent.startDate === props.selectedCalEvent.endDate
                  ? props.selectedCalEvent.startDate
                  : `${props.selectedCalEvent.startDate} - ${props.selectedCalEvent.endDate}`}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  {props.selectedCalEvent.visibility === 'organisers_only' ? 'Organisers Only' : 'Visible to Everyone'}
                </Badge>
                {props.selectedCalEvent.recurrenceType !== 'none' && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 capitalize">
                    Repeats {props.selectedCalEvent.recurrenceType === 'fortnightly' ? 'Fortnightly' : props.selectedCalEvent.recurrenceType}
                  </Badge>
                )}
              </div>
              {props.selectedCalEvent.description && (
                <div className="space-y-1">
                  <h4 className="text-sm font-medium">Details</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{props.selectedCalEvent.description}</p>
                </div>
              )}
              {props.selectedCalEvent.recurrenceEndDate && (
                <div className="text-sm text-muted-foreground">Repeats until {props.selectedCalEvent.recurrenceEndDate}</div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setSelectedCalEvent(null)}>Close</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DailySummaryDialog(props: EventDialogsProps) {
  return (
    <Dialog open={!!props.selectedSummary} onOpenChange={(open) => !open && props.setSelectedSummary(null)}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        {props.selectedSummary && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Daily Summary - {props.selectedSummary.market.name}
              </DialogTitle>
              <DialogDescription>
                {props.selectedSummary.market.date} | Submitted {new Date(props.selectedSummary.summary.submittedAt).toLocaleString("en-GB")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 rounded-lg bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{props.selectedSummary.summary.tradersCheckedIn}/{props.selectedSummary.summary.totalTraders}</p>
                  <p className="text-xs text-muted-foreground">Attendance</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{props.selectedSummary.summary.incidentCount}</p>
                  <p className="text-xs text-muted-foreground">Incidents</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{props.selectedSummary.summary.temperature || "-"}</p>
                  <p className="text-xs text-muted-foreground">{props.selectedSummary.summary.weatherConditions || "Weather"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Operations</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between p-2 bg-muted/30 rounded">
                      <span>Opening Checks</span>
                      <Badge variant="outline" className={props.selectedSummary.summary.openingChecklistComplete ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}>
                        {props.selectedSummary.summary.openingChecklistComplete ? "Complete" : "Pending"}
                      </Badge>
                    </div>
                    <div className="flex justify-between p-2 bg-muted/30 rounded">
                      <span>Closing Checks</span>
                      <Badge variant="outline" className={props.selectedSummary.summary.closingChecklistComplete ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}>
                        {props.selectedSummary.summary.closingChecklistComplete ? "Complete" : "Pending"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Attendance</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between p-2 bg-muted/30 rounded">
                      <span>Checked In</span>
                      <span className="text-green-600 font-medium">{props.selectedSummary.summary.tradersCheckedIn}</span>
                    </div>
                    <div className="flex justify-between p-2 bg-muted/30 rounded">
                      <span>No-Shows</span>
                      <span className="text-red-600 font-medium">{props.selectedSummary.summary.tradersNoShow}</span>
                    </div>
                  </div>
                </div>
              </div>
              {(() => {
                try {
                  const highlights = props.selectedSummary.summary.highlights ? JSON.parse(props.selectedSummary.summary.highlights) : [];
                  if (highlights.length > 0) {
                    return (
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-green-600">Highlights</h4>
                        <ul className="space-y-1">
                          {highlights.map((h: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-sm p-2 bg-green-50 dark:bg-green-950/20 rounded">
                              <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                              {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  }
                } catch { return null; }
                return null;
              })()}
              {(() => {
                try {
                  const issues = props.selectedSummary.summary.issues ? JSON.parse(props.selectedSummary.summary.issues) : [];
                  if (issues.length > 0) {
                    return (
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-amber-600">Issues to Address</h4>
                        <ul className="space-y-1">
                          {issues.map((issue: string, i: number) => (
                            <li key={i} className="flex items-start gap-2 text-sm p-2 bg-amber-50 dark:bg-amber-950/20 rounded">
                              <MoreHorizontal className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                              {issue}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  }
                } catch { return null; }
                return null;
              })()}
              {props.selectedSummary.summary.managerNotes && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Manager Notes</h4>
                  <p className="text-sm p-3 bg-muted/30 rounded border">{props.selectedSummary.summary.managerNotes}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setSelectedSummary(null)}>Close</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CancelDialog(props: EventDialogsProps) {
  return (
    <Dialog open={props.cancelDialogOpen} onOpenChange={(open) => { if (!open) props.setCancelDialogOpen(false); }}>
      <DialogContent className="sm:max-w-md">
        {props.cancelStep === 1 && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <Lock className="h-5 w-5" />
                Confirm Your Identity
              </DialogTitle>
              <DialogDescription>Enter your password to confirm cancellation of "{props.marketToCancel?.name}".</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="cancelEmail">Email</Label>
                <Input id="cancelEmail" type="email" value={props.user?.email || ""} disabled className="bg-muted" data-testid="input-cancel-email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cancelPassword">Password</Label>
                <Input id="cancelPassword" type="password" value={props.cancelPassword} onChange={(e) => { props.setCancelPassword(e.target.value); props.setCancelPasswordError(""); }} onKeyDown={(e) => { if (e.key === 'Enter' && props.cancelPassword) props.handleCancelPasswordSubmit(); }} placeholder="Enter your password" data-testid="input-cancel-password" />
                {props.cancelPasswordError && (
                  <p className="text-sm text-destructive flex items-center gap-1" data-testid="text-password-error">
                    <AlertTriangle className="h-3 w-3" /> {props.cancelPasswordError}
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setCancelDialogOpen(false)}>Go Back</Button>
              <Button variant="destructive" onClick={props.handleCancelPasswordSubmit} disabled={props.isCancelling || !props.cancelPassword} data-testid="button-verify-password">
                {props.isCancelling ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...</> : 'Continue'}
              </Button>
            </DialogFooter>
          </>
        )}
        {props.cancelStep === 2 && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Reason for Cancellation
              </DialogTitle>
              <DialogDescription>Please provide a reason for cancelling "{props.marketToCancel?.name}".</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="cancelReason">Cancellation Reason</Label>
                <Textarea id="cancelReason" value={props.cancelReason} onChange={(e) => props.setCancelReason(e.target.value)} placeholder="e.g. Severe weather warning, venue unavailable..." rows={3} data-testid="input-cancel-reason" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setCancelStep(1)}>Back</Button>
              <Button variant="destructive" onClick={() => props.setCancelStep(3)} disabled={!props.cancelReason.trim()} data-testid="button-reason-continue">Continue</Button>
            </DialogFooter>
          </>
        )}
        {props.cancelStep === 3 && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Notify Traders?
              </DialogTitle>
              <DialogDescription>Would you like to send a message to all traders assigned to "{props.marketToCancel?.name}" about the cancellation?</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-4">
              <Button variant={props.cancelWantsMessage === true ? "default" : "outline"} className="w-full justify-start gap-3 h-auto py-3" onClick={() => { props.setCancelWantsMessage(true); props.setCancelStep(4); }} data-testid="button-message-yes">
                <Send className="h-5 w-5" />
                <div className="text-left">
                  <p className="font-medium">Yes, notify traders</p>
                  <p className="text-xs text-muted-foreground font-normal">Send a message to all assigned traders</p>
                </div>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3" onClick={() => { props.setCancelWantsMessage(false); props.handleCancelSubmit(); }} data-testid="button-message-no">
                <X className="h-5 w-5" />
                <div className="text-left">
                  <p className="font-medium">No, just cancel the event</p>
                  <p className="text-xs text-muted-foreground font-normal">Cancel without sending any notifications</p>
                </div>
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setCancelStep(2)}>Back</Button>
            </DialogFooter>
          </>
        )}
        {props.cancelStep === 4 && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                Message to Traders
              </DialogTitle>
              <DialogDescription>This message will be sent to all traders assigned to "{props.marketToCancel?.name}".</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="cancelMessage">Message</Label>
                <Textarea id="cancelMessage" value={props.cancelMessageContent} onChange={(e) => props.setCancelMessageContent(e.target.value)} placeholder="Type your message to traders about the cancellation..." rows={5} data-testid="input-cancel-message" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => props.setCancelStep(3)}>Back</Button>
              <Button variant="destructive" onClick={props.handleCancelSubmit} disabled={props.isCancelling || !props.cancelMessageContent.trim()} data-testid="button-confirm-cancel">
                {props.isCancelling ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cancelling...</> : 'Cancel Event & Send Message'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RepeatDialog(props: EventDialogsProps) {
  return (
    <Dialog open={props.repeatDialogOpen} onOpenChange={(open) => { if (!props.isSubmitting) props.setRepeatDialogOpen(open); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Repeat Event</DialogTitle>
          <DialogDescription>
            {props.seriesMode
              ? `Create a weekly series from "${props.marketToRepeat?.name}". Select which days of the week the market runs and an end date.`
              : `Create a copy of "${props.marketToRepeat?.name}" with new dates. All other settings will be copied from the original event.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="seriesMode">Create as series</Label>
            <Switch id="seriesMode" checked={props.seriesMode} onCheckedChange={props.setSeriesMode} disabled={props.isSubmitting} data-testid="switch-series-mode" />
          </div>
          {!props.seriesMode && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="repeatStartDate">Start Date</Label>
                <DatePicker id="repeatStartDate" value={props.repeatStartDate} onChange={(e) => props.setRepeatStartDate(e.target.value)} required disabled={props.isSubmitting} data-testid="input-repeat-start-date" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="repeatEndDate">End Date</Label>
                <DatePicker id="repeatEndDate" value={props.repeatEndDate} onChange={(e) => props.setRepeatEndDate(e.target.value)} disabled={props.isSubmitting} data-testid="input-repeat-end-date" />
              </div>
            </div>
          )}
          {props.seriesMode && (
            <>
              <div className="space-y-2">
                <Label htmlFor="seriesStartDate">Series Start Date</Label>
                <DatePicker id="seriesStartDate" value={props.repeatStartDate} onChange={(e) => props.setRepeatStartDate(e.target.value)} required disabled={props.isSubmitting} data-testid="input-series-start-date" />
              </div>
              <div className="space-y-2">
                <Label>Days of the week</Label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Mon', value: 1 }, { label: 'Tue', value: 2 },
                    { label: 'Wed', value: 3 }, { label: 'Thu', value: 4 },
                    { label: 'Fri', value: 5 }, { label: 'Sat', value: 6 },
                    { label: 'Sun', value: 0 },
                  ].map((day) => (
                    <label key={day.value} className="flex items-center gap-1.5 cursor-pointer">
                      <Checkbox
                        checked={props.seriesDays.includes(day.value)}
                        onCheckedChange={(checked) => {
                          props.setSeriesDays(prev =>
                            checked
                              ? Array.from(new Set([...prev, day.value])).sort((a, b) => a - b)
                              : prev.filter(d => d !== day.value)
                          );
                        }}
                        disabled={props.isSubmitting}
                        data-testid={`checkbox-day-${day.label.toLowerCase()}`}
                      />
                      <span className="text-sm">{day.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="seriesEndDate">Series End Date</Label>
                <DatePicker id="seriesEndDate" value={props.seriesEndDate} onChange={(e) => props.setSeriesEndDate(e.target.value)} required disabled={props.isSubmitting} data-testid="input-series-end-date" />
              </div>
              {props.repeatStartDate && props.seriesEndDate && props.seriesDays.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  This will create {props.generateSeriesGroups(props.repeatStartDate, props.seriesEndDate, props.seriesDays).length} market entries.
                </p>
              )}
            </>
          )}
          {props.seriesProgress && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{props.seriesProgress.current === 0 ? 'Processing series...' : 'Creating markets...'}</span>
                <span>{props.seriesProgress.current === 0 ? `${props.seriesProgress.total} markets` : `${props.seriesProgress.current} / ${props.seriesProgress.total}`}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                <div className="bg-primary h-2.5 rounded-full transition-all duration-300" style={{ width: `${(props.seriesProgress.current / props.seriesProgress.total) * 100}%` }} />
              </div>
              {props.seriesProgress.failed > 0 && (
                <p className="text-sm text-destructive">{props.seriesProgress.failed} failed so far</p>
              )}
            </div>
          )}
          {props.marketToRepeat && !props.seriesProgress && (
            <div className="p-3 bg-muted rounded-lg text-sm space-y-1">
              <p><span className="text-muted-foreground">Location:</span> {props.marketToRepeat.location}</p>
              <p><span className="text-muted-foreground">Time:</span> {props.marketToRepeat.startTime} - {props.marketToRepeat.endTime}</p>
              <p><span className="text-muted-foreground">Capacity:</span> {props.marketToRepeat.capacity} stalls</p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => props.setRepeatDialogOpen(false)} disabled={props.isSubmitting}>Cancel</Button>
          <Button onClick={props.handleRepeatEvent} disabled={props.isSubmitting || !props.repeatStartDate || (props.seriesMode && (props.seriesDays.length === 0 || !props.seriesEndDate))} data-testid="button-repeat-event">
            {props.isSubmitting
              ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {props.seriesProgress ? `Creating ${props.seriesProgress.current}/${props.seriesProgress.total}...` : 'Creating...'}</>
              : props.seriesMode ? 'Create Series' : 'Repeat Event'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FloorplanDialog(props: EventDialogsProps) {
  const category = props.floorplanMarket ? props.getCategoryForMarket(props.floorplanMarket) : undefined;

  return (
    <Dialog open={!!props.floorplanMarket} onOpenChange={(open) => { if (!open) props.setFloorplanMarket(null); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapIcon className="h-5 w-5" /> Venue Floorplan
          </DialogTitle>
          <DialogDescription>
            {category ? `Floorplan for ${category.name}` : 'Upload or view the venue floorplan'}
          </DialogDescription>
        </DialogHeader>
        {!category ? (
          <div className="text-center py-6 text-muted-foreground"><p>No venue assigned to this event.</p></div>
        ) : category.floorplanUrl && category.floorplanFileName ? (
          !category.floorplanUrl.startsWith('/objects/') ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-destructive/10 rounded-lg p-4">
                <AlertTriangle className="h-8 w-8 text-destructive shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium" data-testid="text-floorplan-unavailable">Document unavailable</p>
                  <p className="text-xs text-destructive">This floorplan needs to be re-uploaded</p>
                </div>
              </div>
              <Button className="w-full" onClick={() => props.floorplanFileRef.current?.click()} disabled={props.isFloorplanUploading} data-testid="button-reupload-floorplan">
                {props.isFloorplanUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Re-upload Floorplan
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-muted/50 rounded-lg p-4">
                <FileText className="h-8 w-8 text-primary shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate" data-testid="text-floorplan-filename">{category.floorplanFileName}</p>
                  <p className="text-xs text-muted-foreground">Current floorplan</p>
                </div>
              </div>
              <div className="flex gap-2">
                <a href={safeUrl(category.floorplanUrl) || '#'} target="_blank" rel="noopener noreferrer" className="flex-1">
                  <Button variant="outline" className="w-full" data-testid="button-view-floorplan">
                    <Download className="mr-2 h-4 w-4" /> Download
                  </Button>
                </a>
                <Button variant="outline" onClick={() => props.floorplanFileRef.current?.click()} disabled={props.isFloorplanUploading} data-testid="button-replace-floorplan">
                  {props.isFloorplanUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  Replace
                </Button>
                <Button variant="outline" onClick={props.handleFloorplanDelete} disabled={props.isFloorplanDeleting} data-testid="button-delete-floorplan">
                  {props.isFloorplanDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
                </Button>
              </div>
            </div>
          )
        ) : (
          <div className="text-center py-6 space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center">
              <MapIcon className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">No floorplan uploaded yet</p>
              <p className="text-xs text-muted-foreground mt-1">Upload a PDF, JPG, or PNG file</p>
            </div>
            <Button onClick={() => props.floorplanFileRef.current?.click()} disabled={props.isFloorplanUploading} data-testid="button-upload-floorplan">
              {props.isFloorplanUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Upload Floorplan
            </Button>
          </div>
        )}
        <input ref={props.floorplanFileRef} type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden"
          onChange={(e) => { const file = e.target.files?.[0]; if (file) props.handleFloorplanUpload(file); }}
          data-testid="input-floorplan-file"
        />
      </DialogContent>
    </Dialog>
  );
}
