import React, { useState, useEffect, useRef } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import OrganiserLayout from "@/components/OrganiserLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, MapPin, Plus, MoreHorizontal, Loader2, FileText, CheckCircle2, Copy, X, Radio, XCircle, ChevronDown, ChevronRight, History, FolderOpen } from "lucide-react";
import { Link, useSearch, useLocation } from "wouter";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Market, MarketCategory, DailySummary, CalendarEvent } from "@shared/schema";
import { DatePicker } from "@/components/ui/date-picker";
import EventDialogs from "./events/EventDialogs";
import { ApplyToSeriesDialog } from "@/components/ApplyToSeriesDialog";

interface BulkSeriesResult {
  index: number;
  success: boolean;
  market?: Market;
  error?: string;
  date: string;
  copiedTraders: number;
  warnings: string[];
}

interface BulkSeriesResponse {
  results: BulkSeriesResult[];
  succeeded: number;
  failed: number;
  total: number;
}

const DEFAULT_ORGANISER_ID = "00000000-0000-0000-0000-000000000001";

const getEffectiveStatus = (market: { status: string }): string => {
  return market.status;
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'live':
      return (
        <Badge className="bg-emerald-600 hover:bg-emerald-700 animate-pulse flex items-center gap-1">
          <Radio className="h-3 w-3" /> Live
        </Badge>
      );
    case 'completed':
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" /> Completed
        </Badge>
      );
    case 'cancelled':
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="h-3 w-3" /> Cancelled
        </Badge>
      );
    case 'upcoming':
    default:
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <CalendarIcon className="h-3 w-3" /> Upcoming
        </Badge>
      );
  }
};

interface MarketEventRowProps {
  market: Market;
  isPrevious: boolean;
  dailySummary: DailySummary | null;
  onViewSummary: () => void;
  onRepeat: () => void;
  onCancel: () => void;
  formatDateRange: (startDate: string, endDate?: string | null) => string;
}

function MarketEventRow({
  market,
  isPrevious,
  dailySummary,
  onViewSummary,
  onRepeat,
  onCancel,
  formatDateRange,
}: MarketEventRowProps) {
  return (
    <div className={`border rounded-lg bg-card overflow-hidden ${isPrevious ? 'opacity-75 hover:opacity-100 transition-opacity' : ''}`} data-testid={`market-row-${market.id}`}>
      <Link
        href={`/organiser/market/${market.id}`}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors no-underline text-foreground"
        data-testid={`link-navigate-market-${market.id}`}
      >
        <div className="flex-1 flex items-center gap-3 min-w-0 flex-wrap">
          <span className="font-medium truncate">{market.name}</span>
          <span className="text-sm text-muted-foreground flex items-center gap-1 shrink-0">
            <CalendarIcon className="h-3 w-3" />
            {formatDateRange(market.date, market.endDate)}
          </span>
          <span className="text-sm text-muted-foreground flex items-center gap-1 shrink-0">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[200px]">{market.location}</span>
          </span>
        </div>
        <div className="shrink-0 flex items-center gap-2" onClick={(e) => e.preventDefault()}>
          {dailySummary && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs h-7"
              onClick={onViewSummary}
              data-testid={`button-view-summary-${market.id}`}
            >
              <CheckCircle2 className="h-3 w-3 text-green-600" />
              <FileText className="h-3 w-3" />
            </Button>
          )}
          {getStatusBadge(getEffectiveStatus(market))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-actions-${market.id}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem data-testid={`action-edit-${market.id}`}>Edit Event</DropdownMenuItem>
              <DropdownMenuItem data-testid={`action-bookings-${market.id}`}>Manage Bookings</DropdownMenuItem>
              <DropdownMenuItem onClick={onRepeat} data-testid={`action-repeat-${market.id}`}>
                <Copy className="mr-2 h-4 w-4" />
                Repeat Event
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive" onClick={onCancel} data-testid={`button-cancel-event-${market.id}`}>
                <XCircle className="mr-2 h-4 w-4" />
                Cancel Event
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Link>
    </div>
  );
}

export default function OrganiserEvents() {
  const { user } = useAuth();
  const searchString = useSearch();
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(searchString);
  const categoryFilter = searchParams.get('category');
  
  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketCategories, setMarketCategories] = useState<MarketCategory[]>([]);
  const [dailySummaries, setDailySummaries] = useState<Record<string, DailySummary>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedSummary, setSelectedSummary] = useState<{ market: Market; summary: DailySummary } | null>(null);
  const [repeatDialogOpen, setRepeatDialogOpen] = useState(false);
  const [marketToRepeat, setMarketToRepeat] = useState<Market | null>(null);
  const [repeatStartDate, setRepeatStartDate] = useState("");
  const [repeatEndDate, setRepeatEndDate] = useState("");
  const [seriesMode, setSeriesMode] = useState(false);
  const [seriesDays, setSeriesDays] = useState<number[]>([]);
  const [seriesEndDate, setSeriesEndDate] = useState("");
  const [seriesProgress, setSeriesProgress] = useState<{ current: number; total: number; succeeded: number; failed: number } | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [seriesPromptOpen, setSeriesPromptOpen] = useState(false);
  const [seriesPromptMarketId, setSeriesPromptMarketId] = useState<string | null>(null);
  const [seriesPromptFields, setSeriesPromptFields] = useState<Record<string, string | null | undefined>>({});
  const [marketToCancel, setMarketToCancel] = useState<Market | null>(null);
  const [cancelStep, setCancelStep] = useState<1 | 2 | 3 | 4>(1);
  const [cancelPassword, setCancelPassword] = useState("");
  const [cancelPasswordError, setCancelPasswordError] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelWantsMessage, setCancelWantsMessage] = useState<boolean | null>(null);
  const [cancelMessageContent, setCancelMessageContent] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<(CalendarEvent & { occurrenceDate?: string; isOccurrence?: boolean })[]>([]);
  const [isCalendarEventOpen, setIsCalendarEventOpen] = useState(false);
  const [editingCalendarEvent, setEditingCalendarEvent] = useState<CalendarEvent | null>(null);
  const [calEventTitle, setCalEventTitle] = useState("");
  const [calEventDescription, setCalEventDescription] = useState("");
  const [calEventStartDate, setCalEventStartDate] = useState("");
  const [calEventEndDate, setCalEventEndDate] = useState("");
  const [calEventVisibility, setCalEventVisibility] = useState<"everyone" | "organisers_only">("everyone");
  const [calEventRecurrence, setCalEventRecurrence] = useState<"none" | "weekly" | "fortnightly" | "monthly">("none");
  const [calEventRecurrenceEnd, setCalEventRecurrenceEnd] = useState("");
  const [isCalEventSubmitting, setIsCalEventSubmitting] = useState(false);
  const [selectedCalEvent, setSelectedCalEvent] = useState<(CalendarEvent & { occurrenceDate?: string; isOccurrence?: boolean }) | null>(null);
  const [floorplanMarket, setFloorplanMarket] = useState<Market | null>(null);
  const [isFloorplanUploading, setIsFloorplanUploading] = useState(false);
  const [isFloorplanDeleting, setIsFloorplanDeleting] = useState(false);
  const floorplanFileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchMarkets();
    fetchMarketCategories();
    fetchCalendarEvents();
  }, []);

  useEffect(() => {
    if (categoryFilter && !selectedCategoryId) {
      setSelectedCategoryId(categoryFilter);
    }
  }, [categoryFilter, selectedCategoryId]);

  const fetchMarkets = async () => {
    try {
      const response = await fetch(`/api/markets`);
      if (response.ok) {
        const data = await response.json();
        setMarkets(data);
        
        try {
          const summaryRes = await fetch('/api/daily-summaries');
          if (summaryRes.ok) {
            const allSummaries: DailySummary[] = await summaryRes.json();
            const summaryMap: Record<string, DailySummary> = {};
            allSummaries.forEach((summary) => {
              if (summary.marketId) {
                summaryMap[summary.marketId] = summary;
              }
            });
            setDailySummaries(summaryMap);
          }
        } catch (summaryError) {
          console.error("Error fetching daily summaries:", summaryError);
          toast({ variant: "destructive", title: "Error", description: "Failed to load daily summaries. Please try again." });
        }
      }
    } catch (error) {
      console.error("Error fetching markets:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load markets. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMarketCategories = async () => {
    try {
      const response = await fetch('/api/market-categories');
      if (response.ok) {
        const data = await response.json();
        setMarketCategories(data);
      }
    } catch (error) {
      console.error("Error fetching market categories:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load market categories. Please try again." });
    }
  };

  const fetchCalendarEvents = async () => {
    try {
      const response = await fetch('/api/calendar-events');
      if (response.ok) {
        const data = await response.json();
        setCalendarEvents(data);
      }
    } catch (error) {
      console.error("Error fetching calendar events:", error);
    }
  };

  const getCategoryForMarket = (market: Market): MarketCategory | undefined => {
    return marketCategories.find(c => c.id === market.categoryId);
  };

  const handleFloorplanUpload = async (file: File) => {
    if (!floorplanMarket) return;
    const category = getCategoryForMarket(floorplanMarket);
    if (!category) return;
    setIsFloorplanUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/market-categories/${category.id}/upload-floorplan`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Upload failed');
      }
      toast({ title: "Floorplan Uploaded", description: `${file.name} has been uploaded successfully.` });
      await fetchMarketCategories();
    } catch (error: any) {
      toast({ title: "Upload Failed", description: error.message || "Failed to upload floorplan.", variant: "destructive" });
    } finally {
      setIsFloorplanUploading(false);
      if (floorplanFileRef.current) floorplanFileRef.current.value = '';
    }
  };

  const handleFloorplanDelete = async () => {
    if (!floorplanMarket) return;
    const category = getCategoryForMarket(floorplanMarket);
    if (!category) return;
    setIsFloorplanDeleting(true);
    try {
      const res = await fetch(`/api/market-categories/${category.id}/floorplan`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      toast({ title: "Floorplan Removed" });
      await fetchMarketCategories();
    } catch {
      toast({ title: "Error", description: "Failed to remove floorplan.", variant: "destructive" });
    } finally {
      setIsFloorplanDeleting(false);
    }
  };


  const resetCalEventForm = () => {
    setCalEventTitle("");
    setCalEventDescription("");
    setCalEventStartDate("");
    setCalEventEndDate("");
    setCalEventVisibility("everyone");
    setCalEventRecurrence("none");
    setCalEventRecurrenceEnd("");
    setEditingCalendarEvent(null);
  };

  const openEditCalEvent = async (event: CalendarEvent & { isOccurrence?: boolean }) => {
    try {
      const res = await fetch(`/api/calendar-events/${event.id}`);
      if (!res.ok) throw new Error("Failed to load event");
      const baseEvent: CalendarEvent = await res.json();
      setEditingCalendarEvent(baseEvent);
      setCalEventTitle(baseEvent.title);
      setCalEventDescription(baseEvent.description || "");
      setCalEventStartDate(baseEvent.startDate);
      setCalEventEndDate(baseEvent.endDate);
      setCalEventVisibility(baseEvent.visibility as "everyone" | "organisers_only");
      setCalEventRecurrence(baseEvent.recurrenceType as "none" | "weekly" | "fortnightly" | "monthly");
      setCalEventRecurrenceEnd(baseEvent.recurrenceEndDate || "");
      setIsCalendarEventOpen(true);
    } catch {
      toast({ title: "Error", description: "Could not load event details.", variant: "destructive" });
    }
  };

  const handleCalEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calEventTitle || !calEventStartDate || !calEventEndDate) {
      toast({ title: "Missing Details", description: "Please fill in the title and dates.", variant: "destructive" });
      return;
    }
    setIsCalEventSubmitting(true);
    try {
      const body = {
        title: calEventTitle,
        description: calEventDescription || undefined,
        startDate: calEventStartDate,
        endDate: calEventEndDate,
        visibility: calEventVisibility,
        recurrenceType: calEventRecurrence,
        recurrenceEndDate: calEventRecurrence !== 'none' ? calEventRecurrenceEnd || undefined : undefined,
      };

      const url = editingCalendarEvent
        ? `/api/calendar-events/${editingCalendarEvent.id}`
        : '/api/calendar-events';
      const method = editingCalendarEvent ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        setIsCalendarEventOpen(false);
        resetCalEventForm();
        fetchCalendarEvents();
        toast({
          title: editingCalendarEvent ? "Event Updated" : "Event Created",
          description: `"${calEventTitle}" has been ${editingCalendarEvent ? 'updated' : 'added to your calendar'}.`,
        });
      } else {
        const err = await response.json();
        toast({ title: "Error", description: err.error || "Failed to save event.", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save calendar event.", variant: "destructive" });
    } finally {
      setIsCalEventSubmitting(false);
    }
  };

  const handleDeleteCalEvent = async (eventId: string, deleteType: 'single' | 'future' | 'all', occurrenceDate?: string) => {
    try {
      let response: Response;
      if (deleteType === 'single' && occurrenceDate) {
        response = await fetch(`/api/calendar-events/${eventId}/exclude-date`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: occurrenceDate }),
        });
      } else if (deleteType === 'future' && occurrenceDate) {
        response = await fetch(`/api/calendar-events/${eventId}/delete-future`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fromDate: occurrenceDate }),
        });
      } else {
        response = await fetch(`/api/calendar-events/${eventId}`, { method: 'DELETE' });
      }
      if (response.ok || response.status === 204) {
        fetchCalendarEvents();
        const msg = deleteType === 'single' ? "This occurrence has been removed."
          : deleteType === 'future' ? "This and all future occurrences have been removed."
          : "The calendar event has been deleted.";
        toast({ title: "Done", description: msg });
      } else {
        const err: { error?: string } = await response.json().catch(() => ({}));
        toast({ title: "Error", description: err.error || "Failed to modify calendar event.", variant: "destructive" });
      }
      setSelectedCalEvent(null);
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete calendar event.", variant: "destructive" });
    }
  };

  const handleCreateMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const selectedCategory = marketCategories.find(c => c.id === selectedCategoryId);
    const startDate = (formData.get('startDate') as string)?.trim();
    const startTime = (formData.get('startTime') as string)?.trim();
    const endTime = (formData.get('endTime') as string)?.trim();
    const capacity = (formData.get('capacity') as string)?.trim();

    const missingFields: string[] = [];
    if (!selectedCategory) missingFields.push("Market");
    if (!startDate) missingFields.push("Start Date");
    if (!startTime) missingFields.push("Start Time");
    if (!endTime) missingFields.push("End Time");
    if (!capacity) missingFields.push("Capacity");

    if (missingFields.length > 0) {
      toast({
        title: "Missing Details",
        description: `Please fill in the following: ${missingFields.join(", ")}.`,
        variant: "destructive"
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const endDate = formData.get('endDate') as string;
      
      const response = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organiserId: DEFAULT_ORGANISER_ID,
          categoryId: selectedCategoryId,
          name: selectedCategory?.name ?? '',
          location: selectedCategory?.location || selectedCategory?.name || '',
          date: startDate,
          endDate: endDate || undefined,
          startTime: startTime,
          endTime: endTime,
          capacity: capacity,
          status: 'upcoming',
          wasteFacilities: formData.get('wasteFacilities') || undefined,
          waterFacilities: formData.get('waterFacilities') || undefined,
          loadingBays: formData.get('loadingBays') || undefined,
          keyContactDetails: formData.get('keyContactDetails') || undefined,
          wifiName: formData.get('wifiName') || undefined,
          wifiPassword: formData.get('wifiPassword') || undefined,
        })
      });

      if (response.ok) {
        const newMarket = await response.json();
        setMarkets([...markets, newMarket]);
        setIsCreateOpen(false);
        setSelectedCategoryId("");
        toast({
          title: "Event Created",
          description: `${newMarket.name} event has been successfully added.`,
        });
      } else {
        await throwIfFetchFailed(response, 'Failed to create event');
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create event. Please check all details are filled in and try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const createSingleMarketCopy = async (marketToRepeat: Market, date: string, eventEndDate?: string): Promise<{ market: Market; copiedTraders: number }> => {
    const response = await fetch('/api/markets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organiserId: marketToRepeat.organiserId,
        categoryId: marketToRepeat.categoryId,
        name: marketToRepeat.name,
        location: marketToRepeat.location,
        date: date,
        endDate: eventEndDate || undefined,
        startTime: marketToRepeat.startTime,
        endTime: marketToRepeat.endTime,
        capacity: marketToRepeat.capacity,
        status: 'upcoming',
        wasteFacilities: marketToRepeat.wasteFacilities || undefined,
        waterFacilities: marketToRepeat.waterFacilities || undefined,
        loadingBays: marketToRepeat.loadingBays || undefined,
        keyContactDetails: marketToRepeat.keyContactDetails || undefined,
        wifiName: marketToRepeat.wifiName || undefined,
        wifiPassword: marketToRepeat.wifiPassword || undefined,
      })
    });

    if (!response.ok) {
      await throwIfFetchFailed(response, 'Failed to create market');
    }

    const newMarket = await response.json();

    try {
      const docsRes = await fetch(`/api/markets/${marketToRepeat.id}/documents`);
      if (docsRes.ok) {
        const docs = await docsRes.json();
        for (const doc of docs) {
          const copyFormData = new FormData();
          try {
            const fileRes = await fetch(doc.fileUrl);
            const blob = await fileRes.blob();
            copyFormData.append('file', blob, doc.fileName);
            copyFormData.append('documentType', doc.documentType);
            await fetch(`/api/markets/${newMarket.id}/documents`, {
              method: 'POST',
              body: copyFormData,
            });
          } catch {
          }
        }
      }
    } catch {
    }

    let copiedCount = 0;
    const copiedTraderIds = new Set<string>();

    const interestResponse = await fetch(`/api/interest-requests/market/${marketToRepeat.id}`);
    if (interestResponse.ok) {
      const marketRequests = await interestResponse.json();
      const acceptedRequests = marketRequests.filter(
        (req: any) => req.status === 'accepted'
      );
      for (const request of acceptedRequests) {
        const copyResponse = await fetch('/api/interest-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId: request.traderId,
            marketId: newMarket.id,
            traderMessage: request.traderMessage || '',
            status: 'accepted',
            organiserResponse: 'Automatically copied from repeated event',
            assignedStallNumber: request.assignedStallNumber
          })
        });
        if (copyResponse.ok) {
          copiedCount++;
          copiedTraderIds.add(request.traderId);
        }
      }
    }

    const invitationsResponse = await fetch(`/api/invitations/market/${marketToRepeat.id}`);
    if (invitationsResponse.ok) {
      const invitations = await invitationsResponse.json();
      const acceptedInvitations = invitations.filter(
        (inv: any) => inv.status === 'accepted' && !copiedTraderIds.has(inv.traderId)
      );
      for (const inv of acceptedInvitations) {
        const copyResponse = await fetch('/api/invitations?skipNotifications=true', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId: inv.traderId,
            marketId: newMarket.id,
            stallNumber: inv.stallNumber || undefined,
            status: 'accepted',
          })
        });
        if (copyResponse.ok) {
          copiedCount++;
          copiedTraderIds.add(inv.traderId);
        }
      }
    }

    return { market: newMarket, copiedTraders: copiedCount };
  };

  const formatDateStr = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getWeekMondayKey = (d: Date): string => {
    const dow = d.getDay();
    const diffToMonday = (dow === 0 ? -6 : 1 - dow);
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);
    return formatDateStr(monday);
  };

  const generateSeriesGroups = (startDate: string, endDate: string, selectedDays: number[]): { startDate: string; endDate: string | undefined }[] => {
    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T00:00:00');

    const weekMap = new Map<string, Date[]>();
    const weekOrder: string[] = [];

    const current = new Date(start);
    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (selectedDays.includes(dayOfWeek)) {
        const key = getWeekMondayKey(current);
        if (!weekMap.has(key)) {
          weekMap.set(key, []);
          weekOrder.push(key);
        }
        weekMap.get(key)!.push(new Date(current));
      }
      current.setDate(current.getDate() + 1);
    }

    const groups: { startDate: string; endDate: string | undefined }[] = [];

    for (const key of weekOrder) {
      const days = weekMap.get(key)!;
      let runStart = 0;
      for (let i = 1; i <= days.length; i++) {
        const prevDay = days[i - 1].getDay();
        const currDay = i < days.length ? days[i].getDay() : -1;
        const isConsecutive = currDay === (prevDay === 6 ? 0 : prevDay + 1);
        if (!isConsecutive) {
          const run = days.slice(runStart, i);
          groups.push({
            startDate: formatDateStr(run[0]),
            endDate: run.length > 1 ? formatDateStr(run[run.length - 1]) : undefined,
          });
          runStart = i;
        }
      }
    }

    return groups;
  };

  const handleRepeatEvent = async () => {
    if (!marketToRepeat || !repeatStartDate) {
      toast({
        title: "Error",
        description: "Please select a start date for the repeated event.",
        variant: "destructive"
      });
      return;
    }

    if (seriesMode) {
      if (seriesDays.length === 0) {
        toast({
          title: "Error",
          description: "Please select at least one day of the week.",
          variant: "destructive"
        });
        return;
      }
      if (!seriesEndDate) {
        toast({
          title: "Error",
          description: "Please select a series end date.",
          variant: "destructive"
        });
        return;
      }
      if (seriesEndDate < repeatStartDate) {
        toast({
          title: "Error",
          description: "Series end date must be on or after the start date.",
          variant: "destructive"
        });
        return;
      }

      const groups = generateSeriesGroups(repeatStartDate, seriesEndDate, seriesDays);
      if (groups.length === 0) {
        toast({
          title: "Error",
          description: "No dates match the selected days within the date range.",
          variant: "destructive"
        });
        return;
      }

      setIsSubmitting(true);
      setSeriesProgress({ current: 0, total: groups.length, succeeded: 0, failed: 0 });

      let succeeded = 0;
      let failed = 0;
      let totalTraders = 0;
      let failedDatesList: string[] = [];
      let warningsList: string[] = [];

      try {
        const response = await fetch('/api/markets/bulk-series', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceMarketId: marketToRepeat.id,
            dateRanges: groups,
          }),
        });

        if (!response.ok) {
          await throwIfFetchFailed(response, 'Failed to create market series');
        }

        const data: BulkSeriesResponse = await response.json();
        const results = data.results;
        succeeded = data.succeeded;
        failed = data.failed;
        totalTraders = results.reduce((sum, r) => sum + r.copiedTraders, 0);

        const newMarkets: Market[] = results
          .filter(r => r.success && r.market)
          .map(r => r.market as Market);
        setSeriesProgress({ current: groups.length, total: groups.length, succeeded, failed });
        setMarkets(prev => [...prev, ...newMarkets]);

        failedDatesList = results
          .filter(r => !r.success)
          .map(r => `${r.date}${r.error ? ` (${r.error})` : ''}`);

        warningsList = results.flatMap(r => r.warnings);
      } catch {
        failed = groups.length;
        setSeriesProgress({ current: groups.length, total: groups.length, succeeded: 0, failed: groups.length });
      }

      setRepeatDialogOpen(false);
      setMarketToRepeat(null);
      setRepeatStartDate("");
      setRepeatEndDate("");
      setSeriesMode(false);
      setSeriesDays([]);
      setSeriesEndDate("");
      setSeriesProgress(null);
      setIsSubmitting(false);

      const tradersPerMarket = succeeded > 0 ? Math.round(totalTraders / succeeded) : 0;
      const tradersMsg = tradersPerMarket > 0 ? ` with ${tradersPerMarket} trader${tradersPerMarket !== 1 ? 's' : ''} assigned to each` : '';

      if (failed > 0 && succeeded > 0) {
        const failedInfo = failedDatesList.length > 0
          ? ` Failed dates: ${failedDatesList.join(', ')}.`
          : '';
        toast({
          title: "Series Partially Created",
          description: `Created ${succeeded} of ${groups.length} markets${tradersMsg}. ${failed} failed to create.${failedInfo}`,
          variant: "destructive"
        });
      } else if (failed > 0 && succeeded === 0) {
        toast({
          title: "Series Creation Failed",
          description: `All ${groups.length} markets failed to create. Please try again.`,
          variant: "destructive"
        });
      } else {
        const warningsInfo = warningsList.length > 0 ? ` Note: ${warningsList.join('; ')}` : '';
        toast({
          title: "Series Created",
          description: `Created ${succeeded} markets${tradersMsg}.${warningsInfo}`,
        });
      }
    } else {
      setIsSubmitting(true);
      try {
        const result = await createSingleMarketCopy(marketToRepeat, repeatStartDate, repeatEndDate || undefined);
        setMarkets([...markets, result.market]);
        setRepeatDialogOpen(false);
        setMarketToRepeat(null);
        setRepeatStartDate("");
        setRepeatEndDate("");

        if (result.copiedTraders > 0) {
          toast({
            title: "Event Repeated",
            description: `${result.market.name} created with ${result.copiedTraders} trader${result.copiedTraders !== 1 ? 's' : ''} assigned to the same stalls.`,
          });
        } else {
          toast({
            title: "Event Repeated",
            description: `${result.market.name} has been duplicated with new dates.`,
          });
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to repeat event. Please try again.";
        toast({
          title: "Error",
          description: message,
          variant: "destructive"
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const openRepeatDialog = (market: Market) => {
    setMarketToRepeat(market);
    setRepeatStartDate("");
    setRepeatEndDate("");
    setSeriesMode(false);
    const sourceDay = market.date ? new Date(market.date + 'T00:00:00').getDay() : -1;
    setSeriesDays(sourceDay >= 0 ? [sourceDay] : []);
    setSeriesEndDate("");
    setSeriesProgress(null);
    setRepeatDialogOpen(true);
  };

  const openCancelDialog = (market: Market) => {
    setMarketToCancel(market);
    setCancelStep(1);
    setCancelPassword("");
    setCancelPasswordError("");
    setCancelReason("");
    setCancelWantsMessage(null);
    setCancelMessageContent("");
    setCancelDialogOpen(true);
  };

  const handleCancelPasswordSubmit = async () => {
    setCancelPasswordError("");
    setIsCancelling(true);
    try {
      const response = await fetch('/api/organiser/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: cancelPassword })
      });
      if (!response.ok) {
        const data = await response.json();
        setCancelPasswordError(data.error || "Incorrect password. Please try again.");
        setIsCancelling(false);
        return;
      }
      setIsCancelling(false);
      setCancelStep(2);
    } catch {
      setCancelPasswordError("Something went wrong. Please try again.");
      setIsCancelling(false);
    }
  };

  const handleCancelSubmit = async () => {
    if (!marketToCancel) return;
    setIsCancelling(true);
    try {
      const response = await fetch(`/api/markets/${marketToCancel.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: cancelPassword,
          reason: cancelReason,
          sendMessage: cancelWantsMessage && cancelMessageContent.trim().length > 0,
          messageContent: cancelMessageContent,
        })
      });
      if (response.ok) {
        const updatedMarket = await response.json();
        setMarkets(markets.map(m => m.id === updatedMarket.id ? updatedMarket : m));
        setCancelDialogOpen(false);
        toast({
          title: "Event Cancelled",
          description: cancelWantsMessage && cancelMessageContent.trim()
            ? `${updatedMarket.name} has been cancelled and traders have been notified.`
            : `${updatedMarket.name} has been cancelled.`,
        });
        // If this event is part of a series, offer to cancel the rest of the series too.
        if (updatedMarket.seriesId) {
          setSeriesPromptMarketId(updatedMarket.id);
          setSeriesPromptFields({
            status: "cancelled",
            ...(cancelReason ? { cancellationReason: cancelReason } : {}),
          });
          setSeriesPromptOpen(true);
        }
      } else {
        await throwIfFetchFailed(response, 'Failed to cancel event');
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to cancel event. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const formatDateRange = (startDate: string, endDate?: string | null) => {
    if (!endDate || startDate === endDate) {
      return startDate;
    }
    return `${startDate} - ${endDate}`;
  };

  const statusFilter = searchParams.get('status');
  
  const filteredMarkets = markets.filter(m => {
    const matchesCategory = !categoryFilter || m.categoryId === categoryFilter;
    const effectiveStatus = getEffectiveStatus(m);
    const matchesStatus = !statusFilter || effectiveStatus === statusFilter;
    return matchesCategory && matchesStatus;
  });

  const parseMarketDate = (dateStr: string): Date => {
    const parsed = new Date(dateStr + 'T00:00:00');
    return isNaN(parsed.getTime()) ? new Date(0) : parsed;
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isPastMarket = (market: Market): boolean => {
    const status = getEffectiveStatus(market);
    if (status === 'completed' || status === 'cancelled') return true;
    const endDate = market.endDate || market.date;
    const d = parseMarketDate(endDate);
    return d < today;
  };

  const getMonthKey = (dateStr: string): string => {
    const d = parseMarketDate(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const formatMonthLabel = (monthKey: string): string => {
    const [year, month] = monthKey.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  };

  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const groupByMonth = (marketsList: Market[]) => {
    const monthMap = new Map<string, Market[]>();

    for (const market of marketsList) {
      const key = getMonthKey(market.date);
      if (!monthMap.has(key)) {
        monthMap.set(key, []);
      }
      monthMap.get(key)!.push(market);
    }

    const currentAndFuture: { monthKey: string; label: string; markets: Market[] }[] = [];
    const past: { monthKey: string; label: string; markets: Market[] }[] = [];

    for (const [monthKey, markets] of Array.from(monthMap.entries())) {
      const entry = { monthKey, label: formatMonthLabel(monthKey), markets: markets.sort((a, b) => parseMarketDate(a.date).getTime() - parseMarketDate(b.date).getTime()) };
      if (monthKey >= currentMonthKey) {
        currentAndFuture.push(entry);
      } else {
        past.push(entry);
      }
    }

    currentAndFuture.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    past.sort((a, b) => b.monthKey.localeCompare(a.monthKey));

    return [...currentAndFuture, ...past];
  };

  const monthSections = groupByMonth(filteredMarkets);

  const [hasAutoExpanded, setHasAutoExpanded] = useState(false);

  useEffect(() => {
    if (!isLoading && !hasAutoExpanded && monthSections.length > 0) {
      const hasCurrentMonth = monthSections.some(s => s.monthKey === currentMonthKey);
      if (hasCurrentMonth) {
        setExpandedSections(prev => {
          const next = new Set(prev);
          next.add(currentMonthKey);
          return next;
        });
      }
      setHasAutoExpanded(true);
    }
  }, [isLoading, hasAutoExpanded, monthSections.length]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const toggleCategory = (categoryKey: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryKey)) {
        next.delete(categoryKey);
      } else {
        next.add(categoryKey);
      }
      return next;
    });
  };

  const groupByCategory = (marketsList: Market[]) => {
    const groups: { categoryId: string; categoryName: string; markets: Market[] }[] = [];
    const grouped = new Map<string, Market[]>();
    
    for (const market of marketsList) {
      const catId = market.categoryId || 'uncategorised';
      if (!grouped.has(catId)) {
        grouped.set(catId, []);
      }
      grouped.get(catId)!.push(market);
    }

    for (const [catId, catMarkets] of Array.from(grouped.entries())) {
      const category = marketCategories.find(c => c.id === catId);
      groups.push({
        categoryId: catId,
        categoryName: category?.name || 'Uncategorised',
        markets: catMarkets,
      });
    }

    groups.sort((a, b) => a.categoryName.localeCompare(b.categoryName));
    return groups;
  };

  
  const activeCategory = categoryFilter 
    ? marketCategories.find(c => c.id === categoryFilter) 
    : null;

  const clearFilter = () => {
    setLocation('/organiser/events');
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
            <h1 className="text-3xl font-serif font-bold text-foreground">Events & Schedule</h1>
            <p className="text-muted-foreground mt-1">Manage market dates and trader allocations.</p>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { resetCalEventForm(); setIsCalendarEventOpen(true); }} data-testid="button-add-calendar-event">
              <Plus className="mr-2 h-4 w-4" /> Calendar Event
            </Button>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="shadow-sm">
                  <Plus className="mr-2 h-4 w-4" /> Create Event
                </Button>
              </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
                <DialogDescription>
                  Add a new market location and schedule.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMarket} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="market">Market</Label>
                  <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                    <SelectTrigger data-testid="select-market">
                      <SelectValue placeholder="Select a market..." />
                    </SelectTrigger>
                    <SelectContent>
                      {marketCategories.filter(c => !c.locked).length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          No markets available. Add markets first.
                        </div>
                      ) : (
                        marketCategories.filter(c => !c.locked).map((category) => (
                          <SelectItem key={category.id} value={category.id} data-testid={`select-market-option-${category.id}`}>
                            {category.name} {category.location && `- ${category.location}`}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <DatePicker id="startDate" name="startDate" required data-testid="input-event-start-date" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <DatePicker id="endDate" name="endDate" data-testid="input-event-end-date" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="capacity">Capacity (Stalls)</Label>
                  <Input id="capacity" name="capacity" type="number" min="1" placeholder="50" required data-testid="input-event-capacity" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input id="startTime" name="startTime" type="time" defaultValue="09:00" required data-testid="input-event-start" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input id="endTime" name="endTime" type="time" defaultValue="17:00" required data-testid="input-event-end" />
                  </div>
                </div>

                <div className="border-t pt-4 mt-4">
                  <h4 className="font-medium mb-3">Facilities & Logistics</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="wasteFacilities">Waste Facilities</Label>
                      <Textarea id="wasteFacilities" name="wasteFacilities" placeholder="Describe waste disposal arrangements..." data-testid="input-waste-facilities" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="waterFacilities">Water Facilities</Label>
                      <Textarea id="waterFacilities" name="waterFacilities" placeholder="Describe water supply arrangements..." data-testid="input-water-facilities" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="loadingBays">Loading Bays</Label>
                      <Textarea id="loadingBays" name="loadingBays" placeholder="Describe loading bay locations and access..." data-testid="input-loading-bays" />
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3">Contact & Connectivity</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="keyContactDetails">Key Contact Details</Label>
                      <Textarea id="keyContactDetails" name="keyContactDetails" placeholder="Names, phone numbers, roles..." data-testid="input-key-contacts" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="wifiName">Wi-Fi Name</Label>
                        <Input id="wifiName" name="wifiName" placeholder="Network name" data-testid="input-wifi-name" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="wifiPassword">Wi-Fi Password</Label>
                        <Input id="wifiPassword" name="wifiPassword" placeholder="Network password" data-testid="input-wifi-password" />
                      </div>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting || !selectedCategoryId} data-testid="button-create-event">
                    {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : 'Create Event'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Select 
            value={categoryFilter || "all"} 
            onValueChange={(value) => {
              const params = new URLSearchParams(searchString);
              if (value === "all") {
                params.delete('category');
              } else {
                params.set('category', value);
              }
              const query = params.toString();
              setLocation(`/organiser/events${query ? `?${query}` : ''}`);
            }}
          >
            <SelectTrigger className="w-[220px]" data-testid="filter-category">
              <SelectValue placeholder="Filter by market..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Markets</SelectItem>
              {marketCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select 
            value={searchParams.get('status') || "all"} 
            onValueChange={(value) => {
              const params = new URLSearchParams(searchString);
              if (value === "all") {
                params.delete('status');
              } else {
                params.set('status', value);
              }
              const query = params.toString();
              setLocation(`/organiser/events${query ? `?${query}` : ''}`);
            }}
          >
            <SelectTrigger className="w-[180px]" data-testid="filter-status">
              <SelectValue placeholder="Filter by status..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="live">Live</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          
          {activeCategory && (
            <Badge variant="outline" className="bg-primary/10 border-primary/30 text-primary">
              Market: {activeCategory.name}
            </Badge>
          )}
          {statusFilter && (
            <Badge variant="outline" className="bg-secondary/50 border-secondary text-secondary-foreground capitalize">
              Status: {statusFilter}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredMarkets.length === 0 && activeCategory ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CalendarIcon className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No events for {activeCategory.name}</h3>
              <p className="text-muted-foreground text-center mb-4">
                There are no scheduled events for this market yet.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={clearFilter}>
                  View All Events
                </Button>
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Create Event
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {(() => {
              const firstCurrentIdx = monthSections.findIndex(s => s.monthKey >= currentMonthKey);
              const firstPastIdx = monthSections.findIndex(s => s.monthKey < currentMonthKey);
              return monthSections.map((section, idx) => {
              const isPastMonth = section.monthKey < currentMonthKey;
              const isCurrentMonth = section.monthKey === currentMonthKey;
              const showCurrentHeading = idx === firstCurrentIdx;
              const showPastHeading = idx === firstPastIdx;
              const badgeClass = isCurrentMonth
                ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                : isPastMonth
                  ? 'bg-gray-100 text-gray-600 border-gray-300'
                  : 'bg-blue-100 text-blue-700 border-blue-300';
              const SectionIcon = isCurrentMonth ? Radio : isPastMonth ? History : CalendarIcon;

              return (
                <React.Fragment key={section.monthKey}>
                  {showCurrentHeading && (
                    <h3
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground pt-2 pb-1"
                      data-testid="heading-current-upcoming"
                    >
                      Current &amp; Upcoming
                    </h3>
                  )}
                  {showPastHeading && (
                    <h3
                      className={`text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-1 ${firstCurrentIdx !== -1 ? 'pt-4' : 'pt-2'}`}
                      data-testid="heading-past"
                    >
                      Past
                    </h3>
                  )}
                  <div>
                  <button
                    type="button"
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full border border-border/50 bg-card/60 backdrop-blur-sm hover:bg-card/90 hover:shadow-sm transition-all text-sm font-medium text-foreground/80 hover:text-foreground"
                    onClick={() => toggleSection(section.monthKey)}
                    data-testid={`button-toggle-section-${section.monthKey}`}
                  >
                    <SectionIcon className="mr-2 h-4 w-4" />
                    {section.label}
                    <Badge variant="outline" className={`${badgeClass} rounded-full text-xs`}>
                      {section.markets.length}
                    </Badge>
                    {expandedSections.has(section.monthKey) ? (
                      <ChevronDown className="h-4 w-4 ml-1 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 ml-1 text-muted-foreground" />
                    )}
                  </button>

                  {expandedSections.has(section.monthKey) && section.markets.length > 0 && (
                    <div className="space-y-2 mt-2 pl-3">
                      {groupByCategory(section.markets).map((group) => {
                        const catKey = `${section.monthKey}-${group.categoryId}`;
                        const isCatExpanded = expandedCategories.has(catKey);
                        return (
                          <div key={catKey}>
                            <button
                              type="button"
                              className="w-full flex items-center gap-2 py-2 px-3 rounded-lg text-left hover:bg-muted/40 transition-colors text-sm"
                              onClick={() => toggleCategory(catKey)}
                              data-testid={`button-toggle-category-${catKey}`}
                            >
                              {isCatExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              )}
                              <FolderOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="font-medium text-foreground/80">{group.categoryName}</span>
                              <Badge variant="outline" className="ml-1 rounded-full text-xs bg-muted/50 text-muted-foreground border-border/50">
                                {group.markets.length}
                              </Badge>
                            </button>

                            {isCatExpanded && (
                              <div className="space-y-1.5 mt-1 pl-4">
                                {group.markets.map((market) => (
                                  <MarketEventRow
                                    key={market.id}
                                    market={market}
                                    isPrevious={isPastMarket(market)}
                                    dailySummary={dailySummaries[market.id] || null}
                                    onViewSummary={() => setSelectedSummary({ market, summary: dailySummaries[market.id] })}
                                    onRepeat={() => openRepeatDialog(market)}
                                    onCancel={() => openCancelDialog(market)}
                                    formatDateRange={formatDateRange}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </React.Fragment>
              );
            });
            })()}

            <Button 
              variant="outline" 
              className="w-full py-3 border-dashed border-2 border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/10 transition-all"
              onClick={() => setIsCreateOpen(true)}
              data-testid="button-add-new-market"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add New Market Location
            </Button>
          </div>
        )}

        {calendarEvents.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-serif font-bold text-foreground">Calendar Events</h2>
                <p className="text-sm text-muted-foreground">Non-market events and notes on your schedule</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => { resetCalEventForm(); setIsCalendarEventOpen(true); }} data-testid="button-add-calendar-event-bottom">
                <Plus className="mr-2 h-4 w-4" /> Add Event
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {calendarEvents.map((event, idx) => (
                <Card key={`${event.id}-${event.occurrenceDate || idx}`} className="group hover:shadow-md transition-all border-l-4 border-l-amber-400">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-2">
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                          {event.visibility === 'organisers_only' ? 'Organisers Only' : 'Everyone'}
                        </Badge>
                        {event.recurrenceType !== 'none' && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 capitalize">
                            {event.recurrenceType === 'fortnightly' ? 'Fortnightly' : event.recurrenceType}
                          </Badge>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 -mt-2">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setSelectedCalEvent(event)} data-testid={`button-view-cal-event-${event.id}`}>
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditCalEvent(event)} data-testid={`button-edit-cal-event-${event.id}`}>
                            Edit Event
                          </DropdownMenuItem>
                          {event.recurrenceType !== 'none' && event.occurrenceDate && (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteCalEvent(event.id, 'single', event.occurrenceDate)}
                            >
                              Remove This Occurrence
                            </DropdownMenuItem>
                          )}
                          {event.recurrenceType !== 'none' && event.occurrenceDate && (
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteCalEvent(event.id, 'future', event.occurrenceDate)}
                            >
                              Delete This & Future
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleDeleteCalEvent(event.id, 'all')}
                            data-testid={`button-delete-cal-event-${event.id}`}
                          >
                            <X className="mr-2 h-4 w-4" />
                            Delete {event.recurrenceType !== 'none' ? 'All Occurrences' : 'Event'}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <CardTitle className="text-lg">{event.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {event.startDate === event.endDate
                            ? event.startDate
                            : `${event.startDate} - ${event.endDate}`}
                        </span>
                      </div>
                      {event.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <EventDialogs
          user={user}
          isCalendarEventOpen={isCalendarEventOpen}
          setIsCalendarEventOpen={setIsCalendarEventOpen}
          editingCalendarEvent={editingCalendarEvent}
          calEventTitle={calEventTitle}
          setCalEventTitle={setCalEventTitle}
          calEventDescription={calEventDescription}
          setCalEventDescription={setCalEventDescription}
          calEventStartDate={calEventStartDate}
          setCalEventStartDate={setCalEventStartDate}
          calEventEndDate={calEventEndDate}
          setCalEventEndDate={setCalEventEndDate}
          calEventVisibility={calEventVisibility}
          setCalEventVisibility={setCalEventVisibility}
          calEventRecurrence={calEventRecurrence}
          setCalEventRecurrence={setCalEventRecurrence}
          calEventRecurrenceEnd={calEventRecurrenceEnd}
          setCalEventRecurrenceEnd={setCalEventRecurrenceEnd}
          isCalEventSubmitting={isCalEventSubmitting}
          resetCalEventForm={resetCalEventForm}
          handleCalEventSubmit={handleCalEventSubmit}
          selectedCalEvent={selectedCalEvent}
          setSelectedCalEvent={setSelectedCalEvent}
          selectedSummary={selectedSummary}
          setSelectedSummary={setSelectedSummary}
          cancelDialogOpen={cancelDialogOpen}
          setCancelDialogOpen={setCancelDialogOpen}
          marketToCancel={marketToCancel}
          cancelStep={cancelStep}
          setCancelStep={setCancelStep}
          cancelPassword={cancelPassword}
          setCancelPassword={setCancelPassword}
          cancelPasswordError={cancelPasswordError}
          setCancelPasswordError={setCancelPasswordError}
          cancelReason={cancelReason}
          setCancelReason={setCancelReason}
          cancelWantsMessage={cancelWantsMessage}
          setCancelWantsMessage={setCancelWantsMessage}
          cancelMessageContent={cancelMessageContent}
          setCancelMessageContent={setCancelMessageContent}
          isCancelling={isCancelling}
          handleCancelPasswordSubmit={handleCancelPasswordSubmit}
          handleCancelSubmit={handleCancelSubmit}
          repeatDialogOpen={repeatDialogOpen}
          setRepeatDialogOpen={setRepeatDialogOpen}
          marketToRepeat={marketToRepeat}
          repeatStartDate={repeatStartDate}
          setRepeatStartDate={setRepeatStartDate}
          repeatEndDate={repeatEndDate}
          setRepeatEndDate={setRepeatEndDate}
          seriesMode={seriesMode}
          setSeriesMode={setSeriesMode}
          seriesDays={seriesDays}
          setSeriesDays={setSeriesDays}
          seriesEndDate={seriesEndDate}
          setSeriesEndDate={setSeriesEndDate}
          seriesProgress={seriesProgress}
          isSubmitting={isSubmitting}
          handleRepeatEvent={handleRepeatEvent}
          generateSeriesGroups={generateSeriesGroups}
          floorplanMarket={floorplanMarket}
          setFloorplanMarket={setFloorplanMarket}
          isFloorplanUploading={isFloorplanUploading}
          isFloorplanDeleting={isFloorplanDeleting}
          floorplanFileRef={floorplanFileRef}
          handleFloorplanUpload={handleFloorplanUpload}
          handleFloorplanDelete={handleFloorplanDelete}
          getCategoryForMarket={getCategoryForMarket}
        />
        {seriesPromptMarketId && (
          <ApplyToSeriesDialog
            open={seriesPromptOpen}
            onOpenChange={setSeriesPromptOpen}
            sourceMarketId={seriesPromptMarketId}
            changedFields={seriesPromptFields}
            fieldLabels={{ status: "cancellation", cancellationReason: "cancellation reason" }}
          />
        )}
      </div>
    </OrganiserLayout>
  );
}
