import OrganiserLayout from "@/components/OrganiserLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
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
  UserPlus,
  Upload,
  Bell,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2
} from "lucide-react";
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

interface ActivityItem {
  id: string;
  type: 'application' | 'document' | 'approval' | 'message';
  title: string;
  description: string;
  timestamp: Date | null;
  traderId?: string;
  traderName?: string;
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
  const [markets, setMarkets] = useState<Market[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<{ id: string; title: string; startDate: string; endDate: string; recurrenceType: string }[]>([]);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [documentStats, setDocumentStats] = useState<DocumentStats>({ pending: 0, expired: 0, approved: 0, total: 0 });
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const organiserId = user?.entityId || '';

  useEffect(() => {
    if (organiserId) {
      fetchData();
    }
  }, [organiserId]);

  const fetchData = async () => {
    try {
      const [marketsRes, tradersRes, statsRes, pendingRes, calEventsRes] = await Promise.all([
        fetch(`/api/markets?organiserId=${organiserId}`),
        fetch('/api/traders'),
        fetch('/api/documents/stats'),
        fetch('/api/documents/pending'),
        fetch('/api/calendar-events')
      ]);
      
      let tradersData: Trader[] = [];
      let pendingData: PendingDocument[] = [];
      
      if (marketsRes.ok) {
        const marketsData = await marketsRes.json();
        setMarkets(marketsData);
      }
      
      if (calEventsRes.ok) {
        const calData = await calEventsRes.json();
        setCalendarEvents(calData);
      }
      
      if (tradersRes.ok) {
        tradersData = await tradersRes.json();
        setTraders(tradersData);
      }
      
      if (pendingRes.ok) {
        pendingData = await pendingRes.json();
        setPendingDocuments(pendingData);
      }
      
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setDocumentStats({
          ...statsData,
          approved: statsData.approved || Math.max(0, (statsData.total || 0) - statsData.pending - statsData.expired),
          total: statsData.total || (statsData.pending + statsData.expired + (statsData.approved || 0))
        });
      }
      
      // Generate activity feed from pending documents and traders (independently)
      const activities: ActivityItem[] = [];
      
      // Create activity items from pending documents
      pendingData.slice(0, 5).forEach((doc: PendingDocument) => {
        activities.push({
          id: `doc-${doc.id}`,
          type: 'document',
          title: 'Document Submitted',
          description: `${doc.trader.businessName} uploaded ${DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}`,
          timestamp: safeParseDateString(doc.uploadedAt),
          traderId: doc.traderId,
          traderName: doc.trader.businessName
        });
      });
      
      // Add some application activities from traders
      tradersData.slice(0, 3).forEach((trader: Trader) => {
        activities.push({
          id: `app-${trader.id}`,
          type: 'application',
          title: 'New Application',
          description: `${trader.businessName} applied to join`,
          timestamp: safeParseDateString(trader.createdAt),
          traderId: trader.id,
          traderName: trader.businessName
        });
      });
      
      // Sort by timestamp
      activities.sort((a, b) => (b.timestamp?.getTime() ?? 0) - (a.timestamp?.getTime() ?? 0));
      setActivityFeed(activities.slice(0, 8));
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load dashboard data. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const totalTraders = traders.length;
  const upcomingEvents = markets.filter(m => m.status === 'upcoming').length;
  

  // Items needing attention
  const attentionItems = documentStats.pending + documentStats.expired;

  // Generate 7-day calendar starting from currentDate
  const getCalendarEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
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
        const marketDate = new Date(m.date);
        return marketDate.toDateString() === date.toDateString();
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
        const marketDate = new Date(m.date);
        return marketDate.toDateString() === date.toDateString();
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

  const safeParseDateString = (value: unknown): Date | null => {
    if (!value) return null;
    const d = new Date(value as string);
    return isNaN(d.getTime()) ? null : d;
  };

  const formatTimeAgo = (date: Date | null) => {
    if (!date || isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'application': return <UserPlus className="h-4 w-4" />;
      case 'document': return <Upload className="h-4 w-4" />;
      case 'approval': return <CheckCircle2 className="h-4 w-4" />;
      case 'message': return <Bell className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'application': return 'bg-primary/10 text-primary';
      case 'document': return 'bg-secondary/15 text-secondary';
      case 'approval': return 'bg-primary/10 text-primary';
      case 'message': return 'bg-secondary/15 text-secondary';
      default: return 'bg-muted text-muted-foreground';
    }
  };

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
                        {day.hasMarket && (
                          <div className={`${isCalendarExpanded ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full ${
                            day.isToday ? 'bg-white' : 'bg-primary'
                          }`}></div>
                        )}
                        {day.hasCalendarEvent && (
                          <div className={`${isCalendarExpanded ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full ${
                            day.isToday ? 'bg-amber-200' : 'bg-amber-500'
                          }`}></div>
                        )}
                      </div>
                      {isCalendarExpanded && day.hasMarket && (
                        <span className={`text-[10px] mt-2 text-center truncate w-full ${
                          day.isToday ? 'text-white/90' : 'text-primary'
                        }`}>
                          {day.markets[0]?.name}
                        </span>
                      )}
                      {isCalendarExpanded && !day.hasMarket && day.hasCalendarEvent && (
                        <span className={`text-[10px] mt-2 text-center truncate w-full ${
                          day.isToday ? 'text-white/90' : 'text-amber-600'
                        }`}>
                          {day.calendarEvents[0]?.title}
                        </span>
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
                          {day.hasMarket && (
                            <div className={`rounded-full ${isCalendarExpanded ? 'w-1.5 h-1.5 mt-1' : 'w-1 h-1'} ${
                              day.isToday ? 'bg-white' : 'bg-primary'
                            }`}></div>
                          )}
                          {day.hasCalendarEvent && (
                            <div className={`rounded-full ${isCalendarExpanded ? 'w-1.5 h-1.5 mt-1' : 'w-1 h-1'} ${
                              day.isToday ? 'bg-amber-200' : 'bg-amber-500'
                            }`}></div>
                          )}
                        </div>
                        {isCalendarExpanded && day.hasMarket && (
                          <span className={`text-[8px] mt-1 text-center truncate w-full ${
                            day.isToday ? 'text-white/90' : 'text-primary'
                          }`}>
                            {day.markets[0]?.name}
                          </span>
                        )}
                        {isCalendarExpanded && !day.hasMarket && day.hasCalendarEvent && (
                          <span className={`text-[8px] mt-1 text-center truncate w-full ${
                            day.isToday ? 'text-white/90' : 'text-amber-600'
                          }`}>
                            {day.calendarEvents[0]?.title}
                          </span>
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
                  <div className="relative">
                    <div className="absolute left-[19px] top-2 bottom-2 w-px bg-border"></div>
                    <div className="space-y-4">
                      {activityFeed.map((activity) => (
                        <div key={activity.id} className="flex gap-4 relative" data-testid={`activity-item-${activity.id}`}>
                          <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${getActivityColor(activity.type)}`}>
                            {getActivityIcon(activity.type)}
                          </div>
                          <div className="flex-1 min-w-0 pt-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium truncate" data-testid={`text-activity-title-${activity.id}`}>{activity.title}</p>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatTimeAgo(activity.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{activity.description}</p>
                          </div>
                          {activity.traderId && (
                            <Link href={`/organiser/traders/${activity.traderId}`}>
                              <Button variant="ghost" size="sm" className="flex-shrink-0" data-testid={`button-view-activity-${activity.id}`}>
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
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
