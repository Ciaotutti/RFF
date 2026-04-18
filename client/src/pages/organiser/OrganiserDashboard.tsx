import OrganiserLayout from "@/components/OrganiserLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  Calendar,
  CalendarDays,
  FileCheck, 
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  ExternalLink,
  CheckCircle2,
  FileText,
  Upload,
  Bell,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Activity,
  XCircle,
  Mail,
  UserCheck,
  UserX,
  FileX,
  CheckCircle
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import type { Market, Trader, ComplianceDocument, CalendarEvent } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface PendingDocument extends ComplianceDocument {
  trader: Trader;
}

interface DocumentStats {
  pending: number;
  expired: number;
  approved: number;
  total: number;
}

interface ActivityLog {
  id: string;
  actionType: string;
  description: string;
  actorType: string;
  actorName: string | null;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  metadata: string | null;
  createdAt: string;
}

const ACTIVITY_ACTION_CONFIG: Record<string, { icon: typeof Activity; color: string; label: string }> = {
  market_created: { icon: Calendar, color: "text-blue-500", label: "Market Created" },
  market_cancelled: { icon: XCircle, color: "text-red-500", label: "Market Cancelled" },
  invitation_sent: { icon: Mail, color: "text-indigo-500", label: "Invitation Sent" },
  interest_accepted: { icon: UserCheck, color: "text-emerald-500", label: "Interest Accepted" },
  interest_rejected: { icon: UserX, color: "text-red-400", label: "Interest Rejected" },
  document_approved: { icon: FileCheck, color: "text-emerald-500", label: "Document Approved" },
  document_rejected: { icon: FileX, color: "text-red-400", label: "Document Rejected" },
  document_uploaded: { icon: Upload, color: "text-blue-400", label: "Document Uploaded" },
  application_approved: { icon: CheckCircle, color: "text-emerald-500", label: "Application Approved" },
  message_sent: { icon: Mail, color: "text-purple-500", label: "Message Sent" },
};

function getActivityActionConfig(actionType: string) {
  return ACTIVITY_ACTION_CONFIG[actionType] || { icon: Activity, color: "text-muted-foreground", label: actionType };
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};


export default function OrganiserDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const organiserId = user?.entityId || '';

  const dashboardQueryOpts = { staleTime: 0, refetchOnMount: 'always' as const, refetchOnWindowFocus: true };

  const { data: markets = [], isLoading: marketsLoading, isError: marketsError } = useQuery<Market[]>({
    queryKey: ['/api/markets', organiserId],
    queryFn: async () => {
      const res = await fetch(`/api/markets?organiserId=${organiserId}`);
      if (!res.ok) throw new Error('Failed to fetch markets');
      return res.json();
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const { data: traders = [], isLoading: tradersLoading, isError: tradersError } = useQuery<Trader[]>({
    queryKey: ['/api/traders'],
    queryFn: async () => {
      const res = await fetch('/api/traders');
      if (!res.ok) throw new Error('Failed to fetch traders');
      return res.json();
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const { data: documentStats = { pending: 0, expired: 0, approved: 0, total: 0 }, isLoading: statsLoading, isError: statsError } = useQuery<DocumentStats>({
    queryKey: ['/api/documents/stats'],
    queryFn: async () => {
      const res = await fetch('/api/documents/stats');
      if (!res.ok) throw new Error('Failed to fetch document stats');
      const statsData = await res.json();
      return {
        ...statsData,
        approved: statsData.approved || Math.max(0, (statsData.total || 0) - statsData.pending - statsData.expired),
        total: statsData.total || (statsData.pending + statsData.expired + (statsData.approved || 0))
      };
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const { data: pendingDocuments = [], isError: pendingError } = useQuery<PendingDocument[]>({
    queryKey: ['/api/documents/pending'],
    queryFn: async () => {
      const res = await fetch('/api/documents/pending');
      if (!res.ok) throw new Error('Failed to fetch pending documents');
      return res.json();
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const { data: calendarEvents = [], isError: calendarError } = useQuery<{ id: string; title: string; startDate: string; endDate: string; recurrenceType: string }[]>({
    queryKey: ['/api/calendar-events'],
    queryFn: async () => {
      const res = await fetch('/api/calendar-events');
      if (!res.ok) throw new Error('Failed to fetch calendar events');
      return res.json();
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const { data: activityFeed = [], isError: activityError } = useQuery<ActivityLog[]>({
    queryKey: ['/api/activity-logs', 8],
    queryFn: async () => {
      const res = await fetch('/api/activity-logs?limit=8');
      if (!res.ok) throw new Error('Failed to fetch activity logs');
      const data = await res.json();
      return data.logs || [];
    },
    enabled: !!organiserId,
    ...dashboardQueryOpts,
  });

  const isLoading = marketsLoading || tradersLoading || statsLoading;
  const hasError = marketsError || tradersError || statsError || pendingError || calendarError || activityError;

  useEffect(() => {
    if (hasError) {
      toast({ variant: "destructive", title: "Error", description: "Failed to load dashboard data. Please try again." });
    }
  }, [hasError, toast]);

  const totalTraders = traders.length;
  const upcomingEvents = markets.filter(m => m.status === 'upcoming').length;
  

  // Items needing attention
  const attentionItems = documentStats.pending + documentStats.expired;

  // Generate 7-day calendar starting from currentDate
  const getCalendarEventsForDate = (date: Date) => {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return calendarEvents.filter(ev => {
      return dateStr >= ev.startDate && dateStr <= ev.endDate;
    });
  };

  const generateWeekCalendar = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentDate);
      date.setDate(currentDate.getDate() + i);
      const dayMarkets = markets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const dayCalEvents = getCalendarEventsForDate(date);
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        hasMarket: dayMarkets.length > 0,
        hasCalendarEvent: dayCalEvents.length > 0,
        markets: dayMarkets,
        calendarEvents: dayCalEvents
      });
    }
    return days;
  };

  const generateMonthCalendar = () => {
    const today = new Date();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    
    const days = [];
    
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const dayMarkets = markets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const dayCalEvents = getCalendarEventsForDate(date);
      days.push({
        date,
        dayNumber: day,
        isToday: date.toDateString() === today.toDateString(),
        hasMarket: dayMarkets.length > 0,
        hasCalendarEvent: dayCalEvents.length > 0,
        markets: dayMarkets,
        calendarEvents: dayCalEvents
      });
    }
    
    return days;
  };

  // Navigation handlers
  const navigatePrevious = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else {
      newDate.setMonth(newDate.getMonth() - 1);
    }
    setCurrentDate(newDate);
  };

  const navigateNext = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const weekDays = generateWeekCalendar();
  const monthDays = generateMonthCalendar();
  const weekdayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];


  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="flex items-end justify-between rounded-xl px-6 py-5 bg-primary">
          <div>
            <h1 className="text-2xl font-serif font-bold text-primary-foreground">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
            <p className="mt-0.5 text-sm text-primary-foreground/70">Here's what's happening with your markets today.</p>
          </div>
          <p className="text-sm text-primary-foreground/70 hidden md:block">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>

        {/* Stats Bar */}
        <Card className="shadow-sm overflow-hidden">
          <div className="flex flex-wrap">
            <Link href="/organiser/traders" className="flex-1 min-w-[50%] md:min-w-0 p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors cursor-pointer border-b md:border-b-0 md:border-r border-border" data-testid="card-total-traders">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-xl font-bold text-foreground leading-none" data-testid="text-total-traders-count">{totalTraders}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Traders</p>
              </div>
            </Link>
            
            <Link href="/organiser/approvals" className="flex-1 min-w-[50%] md:min-w-0 p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors cursor-pointer border-b md:border-b-0 md:border-r border-border" data-testid="card-pending-approvals">
              <div className="h-10 w-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <div className="text-xl font-bold text-foreground leading-none" data-testid="text-pending-count">{documentStats.pending}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Pending</p>
              </div>
            </Link>
            
            <Link href="/organiser/events" className="flex-1 min-w-[50%] md:min-w-0 p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors cursor-pointer border-b md:border-b-0 md:border-r border-border" data-testid="card-upcoming-events">
              <div className="h-10 w-10 rounded-full bg-chart-3/10 flex items-center justify-center shrink-0">
                <CalendarDays className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <div className="text-xl font-bold text-foreground leading-none" data-testid="text-events-count">{upcomingEvents}</div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[100px]">
                  {(() => {
                    const nextMarket = markets
                      .filter(m => m.status === 'upcoming')
                      .sort((a, b) => a.date.localeCompare(b.date))[0];
                    return nextMarket ? `Next: ${nextMarket.name}` : 'Next Market';
                  })()}
                </p>
              </div>
            </Link>
            
            <Link href="/organiser/approvals" className="flex-1 min-w-[50%] md:min-w-0 p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors cursor-pointer" data-testid="card-compliance-alerts">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${documentStats.expired > 0 ? 'bg-destructive/10' : 'bg-chart-4/10'}`}>
                <AlertTriangle className={`h-5 w-5 ${documentStats.expired > 0 ? 'text-destructive' : 'text-chart-4'}`} />
              </div>
              <div>
                <div className={`text-xl font-bold leading-none ${documentStats.expired > 0 ? 'text-destructive' : 'text-foreground'}`} data-testid="text-expired-count">{documentStats.expired}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Alerts</p>
              </div>
            </Link>
          </div>
        </Card>

        {attentionItems > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex items-center justify-center h-8 w-8 rounded-full bg-amber-100 text-amber-700 shrink-0">
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-amber-900">{attentionItems} items needing attention</p>
                <p className="text-xs text-amber-700">{documentStats.pending} pending approvals, {documentStats.expired} expired documents</p>
              </div>
            </div>
            <Link href="/organiser/approvals">
              <Button size="sm" className="bg-primary hover:bg-primary/90 w-full sm:w-auto" data-testid="button-review-now">
                Review Now
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        )}

        {/* Calendar Preview */}
        <Card className="shadow-sm border-l-4 border-l-primary/30 overflow-hidden">
          <CardHeader className={isCalendarExpanded ? "pb-3" : "px-3 py-2 pb-1"}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className={`flex items-center gap-1.5 ${isCalendarExpanded ? "text-lg" : "text-sm"}`}>
                  <Calendar className={isCalendarExpanded ? "h-5 w-5" : "h-4 w-4"} />
                  {isCalendarExpanded ? (
                    calendarView === 'week' 
                      ? `Week of ${currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                      : currentDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                  ) : (
                    calendarView === 'week'
                      ? currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                      : currentDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                  )}
                </CardTitle>
                {isCalendarExpanded && (
                  <CardDescription>Upcoming market schedule</CardDescription>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Previous" onClick={navigatePrevious} data-testid="button-calendar-prev">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Next" onClick={navigateNext} data-testid="button-calendar-next">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Select value={calendarView} onValueChange={(value: 'week' | 'month') => setCalendarView(value)}>
                  <SelectTrigger className={isCalendarExpanded ? "w-[100px]" : "w-[70px] h-7 text-xs"} data-testid="select-calendar-view">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={isCalendarExpanded ? "Collapse calendar" : "Expand calendar"}
                  onClick={() => setIsCalendarExpanded(!isCalendarExpanded)}
                  data-testid="button-calendar-expand"
                >
                  {isCalendarExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className={isCalendarExpanded ? "" : "px-3 pt-0 pb-2"}>
            {calendarView === 'week' ? (
              <div className={isCalendarExpanded ? "overflow-x-auto" : ""}>
              <div className={`grid grid-cols-7 ${isCalendarExpanded ? "min-w-[500px] gap-2" : "gap-1"}`}>
                {weekDays.map((day, index) => {
                  const hasAny = day.hasMarket || day.hasCalendarEvent;
                  const dayContent = (
                    <div 
                      data-testid={`calendar-day-${index}`}
                      className={`relative flex flex-col items-center rounded-lg transition-all ${
                        isCalendarExpanded ? 'p-3' : 'p-1.5 py-2'
                      } ${
                        day.isToday 
                          ? 'bg-primary text-white shadow-md' 
                          : day.hasMarket 
                            ? `bg-primary/5 ${isCalendarExpanded ? 'border-2' : 'border'} border-primary/20`
                            : day.hasCalendarEvent
                              ? `bg-amber-50 ${isCalendarExpanded ? 'border-2' : 'border'} border-amber-200`
                              : 'bg-muted/30 hover:bg-muted/50'
                      } ${hasAny ? 'cursor-pointer hover:shadow-lg' : ''}`}
                    >
                      <span className={`font-medium ${isCalendarExpanded ? 'text-xs' : 'text-[10px]'} ${day.isToday ? 'text-white/80' : 'text-muted-foreground'}`}>
                        {day.dayName}
                      </span>
                      <span className={`font-bold ${isCalendarExpanded ? 'text-xl mt-1' : 'text-sm'}`}>
                        {day.dayNumber}
                      </span>
                      <div className={`flex gap-0.5 ${isCalendarExpanded ? 'absolute -bottom-1 left-1/2 transform -translate-x-1/2' : 'mt-0.5'}`}>
                        {day.markets.slice(0, 3).map((m, i) => (
                          <div key={`m-${m.id ?? i}`} className={`${isCalendarExpanded ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full ${
                            day.isToday ? 'bg-white' : 'bg-primary'
                          }`}></div>
                        ))}
                        {day.calendarEvents.slice(0, 3).map((ev, i) => (
                          <div key={`e-${ev.id ?? i}`} className={`${isCalendarExpanded ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full ${
                            day.isToday ? 'bg-amber-200' : 'bg-amber-500'
                          }`}></div>
                        ))}
                      </div>
                      {isCalendarExpanded && hasAny && (
                        <div className="mt-2 w-full flex flex-col gap-0.5">
                          {day.markets.map((m, i) => (
                            <span
                              key={`m-${m.id ?? i}`}
                              title={m.name}
                              className={`text-[10px] text-center truncate w-full ${
                                day.isToday ? 'text-white/90' : 'text-primary'
                              }`}
                            >
                              {m.name}
                            </span>
                          ))}
                          {day.calendarEvents.map((ev, i) => (
                            <span
                              key={`e-${ev.id ?? i}`}
                              title={ev.title}
                              className={`text-[10px] text-center truncate w-full ${
                                day.isToday ? 'text-amber-100' : 'text-amber-600'
                              }`}
                            >
                              {ev.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                  
                  return hasAny ? (
                    <Link key={index} href="/organiser/events">
                      {dayContent}
                    </Link>
                  ) : (
                    <div key={index}>{dayContent}</div>
                  );
                })}
              </div>
              </div>
            ) : (
              <div className={isCalendarExpanded ? "overflow-x-auto" : ""}>
              <div className={isCalendarExpanded ? "min-w-[500px]" : ""}>
                <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1 mb-2" : "gap-0.5 mb-1"}`}>
                  {weekdayHeaders.map((day) => (
                    <div key={day} className={`text-center font-medium text-muted-foreground ${isCalendarExpanded ? 'text-xs py-2' : 'text-[10px] py-0.5'}`}>
                      <span className="sm:hidden">{day.charAt(0)}</span>
                      <span className="hidden sm:inline">{isCalendarExpanded ? day : day.charAt(0)}</span>
                    </div>
                  ))}
                </div>
                <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1" : "gap-0.5"}`}>
                  {monthDays.map((day, index) => {
                    if (day === null) {
                      return <div key={index} className={isCalendarExpanded ? "min-h-[60px]" : "min-h-[28px]"}></div>;
                    }
                    
                    const hasAny = day.hasMarket || day.hasCalendarEvent;
                    const dayContent = (
                      <div 
                        data-testid={`calendar-month-day-${index}`}
                        className={`relative flex flex-col items-center justify-center rounded transition-all ${
                          isCalendarExpanded ? 'p-2 min-h-[60px] rounded-lg' : 'p-0.5 min-h-[28px]'
                        } ${
                          day.isToday 
                            ? 'bg-primary text-white shadow-md' 
                            : day.hasMarket 
                              ? `bg-primary/5 border border-primary/20`
                              : day.hasCalendarEvent
                                ? `bg-amber-50 border border-amber-200`
                                : 'bg-muted/20 hover:bg-muted/40'
                        } ${hasAny ? 'cursor-pointer hover:shadow-md' : ''}`}
                      >
                        <span className={`font-medium leading-none ${isCalendarExpanded ? 'text-sm' : 'text-xs'}`}>
                          {day.dayNumber}
                        </span>
                        <div className="flex gap-0.5 mt-px">
                          {day.markets.slice(0, 3).map((m, i) => (
                            <div key={`m-${m.id ?? i}`} className={`rounded-full ${isCalendarExpanded ? 'w-1.5 h-1.5 mt-1' : 'w-1 h-1'} ${
                              day.isToday ? 'bg-white' : 'bg-primary'
                            }`}></div>
                          ))}
                          {day.calendarEvents.slice(0, 3).map((ev, i) => (
                            <div key={`e-${ev.id ?? i}`} className={`rounded-full ${isCalendarExpanded ? 'w-1.5 h-1.5 mt-1' : 'w-1 h-1'} ${
                              day.isToday ? 'bg-amber-200' : 'bg-amber-500'
                            }`}></div>
                          ))}
                        </div>
                        {isCalendarExpanded && hasAny && (
                          <div className="mt-1 w-full flex flex-col gap-px">
                            {day.markets.map((m, i) => (
                              <span
                                key={`m-${m.id ?? i}`}
                                title={m.name}
                                className={`text-[8px] leading-tight text-center truncate w-full ${
                                  day.isToday ? 'text-white/90' : 'text-primary'
                                }`}
                              >
                                {m.name}
                              </span>
                            ))}
                            {day.calendarEvents.map((ev, i) => (
                              <span
                                key={`e-${ev.id ?? i}`}
                                title={ev.title}
                                className={`text-[8px] leading-tight text-center truncate w-full ${
                                  day.isToday ? 'text-amber-100' : 'text-amber-600'
                                }`}
                              >
                                {ev.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                    
                    return hasAny ? (
                      <Link key={index} href="/organiser/events">
                        {dayContent}
                      </Link>
                    ) : (
                      <div key={index}>{dayContent}</div>
                    );
                  })}
                </div>
              </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
            <Card className="border-l-4 border-l-secondary/40">
              <CardHeader>
                <CardTitle>Activity Feed</CardTitle>
                <CardDescription>Recent actions across your markets</CardDescription>
              </CardHeader>
              <CardContent>
                {activityFeed.length > 0 ? (
                  <div className="space-y-1">
                    {activityFeed.map((activity) => {
                      const config = getActivityActionConfig(activity.actionType);
                      const Icon = config.icon;
                      const timeAgo = formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true });
                      const fullDate = format(new Date(activity.createdAt), "dd MMM yyyy, HH:mm");

                      return (
                        <div
                          key={activity.id}
                          className="group flex gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                          data-testid={`activity-item-${activity.id}`}
                        >
                          <div className={`mt-0.5 shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-muted/60 ${config.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm leading-snug text-foreground" data-testid={`text-activity-title-${activity.id}`}>{activity.description}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground" title={fullDate}>
                                {timeAgo}
                              </span>
                              {activity.actorType === "trader" && activity.actorName && (
                                <Badge variant="outline" className="text-[10px] py-0 px-1.5 ml-1">
                                  Trader
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p>No recent activity</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-l-4 border-l-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-secondary" />
                  Pending Approvals
                </CardTitle>
                <CardDescription>Documents waiting for your review</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingDocuments.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-12 w-12 mx-auto text-primary mb-3" />
                    <p className="text-sm text-muted-foreground">All caught up! No pending approvals.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingDocuments.slice(0, 6).map(doc => (
                      <div 
                        key={doc.id} 
                        className="rounded-lg border p-4 hover:shadow-sm transition-shadow"
                        data-testid={`card-pending-doc-${doc.id}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-secondary/15 flex items-center justify-center text-secondary font-semibold">
                              {doc.trader.businessName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-sm" data-testid={`text-trader-name-${doc.id}`}>{doc.trader.businessName}</p>
                              <p className="text-xs text-muted-foreground">{doc.trader.contactName}</p>
                            </div>
                          </div>
                          <Link href={`/organiser/traders/${doc.traderId}`}>
                            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" data-testid={`button-view-trader-${doc.traderId}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                        <div className="mt-3 pt-3 border-t">
                          <Badge variant="outline" className="bg-secondary/10 text-secondary border-secondary/30">
                            {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {pendingDocuments.length > 6 && (
                  <div className="mt-4 text-center">
                    <Link href="/organiser/approvals">
                      <Button variant="outline" data-testid="button-view-all-pending">
                        View All {pendingDocuments.length} Pending
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
        </div>
      </div>
    </OrganiserLayout>
  );
}
