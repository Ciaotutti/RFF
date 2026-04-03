import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Send, AlertTriangle, Calendar as CalendarIcon, Loader2
} from "lucide-react";
import type { MessageTemplate } from "@shared/schema";

const MESSAGE_CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'alert', label: 'Alert (Popup)' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'document', label: 'Document Request' },
  { value: 'promotion', label: 'Promotion' },
];

export interface BulkMessagingDialogsProps {
  previewDialogOpen: boolean;
  setPreviewDialogOpen: (v: boolean) => void;
  confirmDialogOpen: boolean;
  setConfirmDialogOpen: (v: boolean) => void;
  scheduleDialogOpen: boolean;
  setScheduleDialogOpen: (v: boolean) => void;
  templateDialogOpen: boolean;
  setTemplateDialogOpen: (v: boolean) => void;
  bulkSummaryConfirmOpen: boolean;
  setBulkSummaryConfirmOpen: (v: boolean) => void;

  messageCategory: string;
  selectedCount: number;
  subject: string;
  message: string;
  sendMessageMutationIsPending: boolean;
  handleSendMessage: (scheduled: boolean) => void;

  scheduledDate: string;
  setScheduledDate: (v: string) => void;
  scheduledTime: string;
  setScheduledTime: (v: string) => void;

  editingTemplate: MessageTemplate | null;
  templateName: string;
  setTemplateName: (v: string) => void;
  templateCategory: string;
  setTemplateCategory: (v: string) => void;
  templateSubject: string;
  setTemplateSubject: (v: string) => void;
  templateContent: string;
  setTemplateContent: (v: string) => void;
  handleSaveTemplate: () => void;
  createTemplateMutationIsPending: boolean;
  updateTemplateMutationIsPending: boolean;

  bulkSummaryStartDate: string;
  bulkSummaryEndDate: string;
  sendingBulkSummary: boolean;
  handleSendBulkSummary: () => void;
}

export default function BulkMessagingDialogs(props: BulkMessagingDialogsProps) {
  return (
    <>
      <Dialog open={props.previewDialogOpen} onOpenChange={props.setPreviewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Message Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="border rounded-lg p-4 bg-muted/30">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={props.messageCategory === 'alert' ? 'destructive' : 'secondary'}>
                  {MESSAGE_CATEGORIES.find(c => c.value === props.messageCategory)?.label}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-1">To: {props.selectedCount} traders</p>
              <p className="text-sm text-muted-foreground">Subject: {props.subject || '(No subject)'}</p>
            </div>
            <div className="border rounded-lg p-6 bg-white min-h-[200px] whitespace-pre-wrap">
              {props.message || '(No message content)'}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => props.setPreviewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={props.confirmDialogOpen} onOpenChange={props.setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Send</DialogTitle>
            <DialogDescription>
              You are about to send this message to {props.selectedCount} traders.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {props.messageCategory === 'alert' && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 text-red-700 mb-4">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p className="text-sm">
                  This is an <strong>Alert</strong> message. It will appear as a popup that traders must acknowledge when they log in.
                </p>
              </div>
            )}
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                This action cannot be undone. Please verify that the message content and recipient list are correct before sending.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => props.setConfirmDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => props.handleSendMessage(false)} disabled={props.sendMessageMutationIsPending} data-testid="button-confirm-send">
              <Send className="h-4 w-4 mr-2" />
              {props.sendMessageMutationIsPending ? 'Sending...' : 'Send Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={props.scheduleDialogOpen} onOpenChange={props.setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Message</DialogTitle>
            <DialogDescription>
              Choose when to send this message to {props.selectedCount} traders.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label>Date</Label>
              <DatePicker
                value={props.scheduledDate}
                onChange={(e) => props.setScheduledDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Time</Label>
              <Input
                type="time"
                value={props.scheduledTime}
                onChange={(e) => props.setScheduledTime(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => props.setScheduleDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => props.handleSendMessage(true)} disabled={!props.scheduledDate || !props.scheduledTime || props.sendMessageMutationIsPending}>
              <CalendarIcon className="h-4 w-4 mr-2" />
              {props.sendMessageMutationIsPending ? 'Scheduling...' : 'Schedule Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={props.templateDialogOpen} onOpenChange={props.setTemplateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{props.editingTemplate ? 'Edit Template' : 'Create New Template'}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label>Template Name</Label>
              <Input
                value={props.templateName}
                onChange={(e) => props.setTemplateName(e.target.value)}
                placeholder="e.g., Market Reminder"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={props.templateCategory} onValueChange={props.setTemplateCategory}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MESSAGE_CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subject</Label>
              <Input
                value={props.templateSubject}
                onChange={(e) => props.setTemplateSubject(e.target.value)}
                placeholder="Email subject line..."
                className="mt-1"
              />
            </div>
            <div>
              <Label>Content</Label>
              <Textarea
                value={props.templateContent}
                onChange={(e) => props.setTemplateContent(e.target.value)}
                placeholder="Message content..."
                className="mt-1 min-h-[150px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => props.setTemplateDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={props.handleSaveTemplate}
              disabled={!props.templateName || !props.templateSubject || !props.templateContent || props.createTemplateMutationIsPending || props.updateTemplateMutationIsPending}
            >
              {(props.createTemplateMutationIsPending || props.updateTemplateMutationIsPending) ? 'Saving...' : 'Save Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={props.bulkSummaryConfirmOpen} onOpenChange={props.setBulkSummaryConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Booking Summaries</DialogTitle>
            <DialogDescription>
              You are about to send personalised booking summaries to {props.selectedCount} trader{props.selectedCount !== 1 ? 's' : ''}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <div className="rounded-lg border p-4 bg-muted/30">
              <p className="text-sm">
                <strong>Period:</strong>{' '}
                {props.bulkSummaryStartDate && new Date(props.bulkSummaryStartDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                {' - '}
                {props.bulkSummaryEndDate && new Date(props.bulkSummaryEndDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <p className="text-sm mt-1">
                <strong>Recipients:</strong> {props.selectedCount} trader{props.selectedCount !== 1 ? 's' : ''}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Each trader will receive an in-app message with only their own bookings for this period. Traders with no bookings will not receive a message.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => props.setBulkSummaryConfirmOpen(false)} data-testid="button-cancel-bulk-summary">
              Cancel
            </Button>
            <Button onClick={props.handleSendBulkSummary} disabled={props.sendingBulkSummary} data-testid="button-confirm-bulk-summary">
              {props.sendingBulkSummary ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              {props.sendingBulkSummary ? 'Sending...' : 'Send Summaries'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
