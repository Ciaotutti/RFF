import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  CalendarDays,
  MapPin,
  FileText,
  Calendar,
  User,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  History
} from "lucide-react";
import { Link } from "wouter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Market, TraderMarketInvitation, ComplianceDocument } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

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

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showOnlyMyMarkets, setShowOnlyMyMarkets] = useState(false);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const traderId = user?.entityId || null;

  const dashboardQueryOpts = { staleTime: 0, refetchOnMount: 'always' as const, refetchOnWindowFocus: true };

  const { data: markets = [], isLoading: marketsLoading, isError: marketsError } = useQuery<Market[]>({
    queryKey: ['/api/markets/trader', traderId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/trader/${traderId}`);
      if (!res.ok) throw new Error('Failed to fetch markets');
      return res.json();
    },
    enabled: !!traderId,
    ...dashboardQueryOpts,
  });

  const { data: allMarkets = [], isError: allMarketsError } = useQuery<Market[]>({
    queryKey: ['/api/markets'],
    queryFn: async () => {
      const res = await fetch('/api/markets');
      if (!res.ok) throw new Error('Failed to fetch all markets');
      return res.json();
    },
    ...dashboardQueryOpts,
  });

  const { data: documents = [], isLoading: docsLoading, isError: docsError } = useQuery<ComplianceDocument[]>({
    queryKey: ['/api/documents/trader', traderId],
    queryFn: async () => {
      const res = await fetch(`/api/documents/trader/${traderId}`);
      if (!res.ok) throw new Error('Failed to fetch documents');
      return res.json();
    },
    enabled: !!traderId,
    ...dashboardQueryOpts,
  });

  const isLoading = (!user) ? false : (marketsLoading || docsLoading);
  const hasError = marketsError || allMarketsError || docsError;

  useEffect(() => {
    if (hasError) {
      toast({ variant: "destructive", title: "Error", description: "Failed to load dashboard data. Please try again." });
    }
  }, [hasError, toast]);

  const getComplianceStats = () => {
    const total = DOCUMENT_TYPES.length;
    const approved = documents.filter(d => d.status === 'approved').length;
    const pending = documents.filter(d => d.status === 'pending').length;
    const rejected = documents.filter(d => d.status === 'rejected').length;
    const missing = total - documents.length;
    
    return { total, approved, pending, rejected, missing };
  };

  const stats = getComplianceStats();
  const completedCount = stats.approved;
  const progress = stats.total > 0 ? Math.round((completedCount / stats.total) * 100) : 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const pastMarketsCount = markets.filter(m => {
    const marketDate = new Date(m.date);
    marketDate.setHours(0, 0, 0, 0);
    return marketDate < today;
  }).length;

  // Filter to only show markets that are today or in the future, sorted by date
  
  const futureMarkets = markets
    .filter(m => {
      const marketDate = new Date(m.date);
      marketDate.setHours(0, 0, 0, 0);
      return marketDate >= today;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  const upcomingMarket = futureMarkets[0];

  const traderMarketIds = new Set(markets.map(m => m.id));

  const generateWeekCalendar = () => {
    const days = [];
    const today = new Date();
    const marketsToShow = showOnlyMyMarkets ? markets : allMarkets;
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentDate);
      date.setDate(currentDate.getDate() + i);
      const dayMarkets = marketsToShow.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const myDayMarkets = markets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        markets: dayMarkets,
        myMarkets: myDayMarkets,
        hasMyMarket: myDayMarkets.length > 0,
        hasOtherMarket: dayMarkets.some(m => !traderMarketIds.has(m.id))
      });
    }
    return days;
  };

  const generateMonthCalendar = () => {
    const today = new Date();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const marketsToShow = showOnlyMyMarkets ? markets : allMarkets;
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    
    const days: (null | {
      date: Date;
      dayNumber: number;
      isToday: boolean;
      markets: Market[];
      myMarkets: Market[];
      hasMyMarket: boolean;
      hasOtherMarket: boolean;
    })[] = [];
    
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const dayMarkets = marketsToShow.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      const myDayMarkets = markets.filter(m => {
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const marketStart = m.date;
        const marketEnd = m.endDate || m.date;
        return dateStr >= marketStart && dateStr <= marketEnd;
      });
      days.push({
        date,
        dayNumber: day,
        isToday: date.toDateString() === today.toDateString(),
        markets: dayMarkets,
        myMarkets: myDayMarkets,
        hasMyMarket: myDayMarkets.length > 0,
        hasOtherMarket: dayMarkets.some(m => !traderMarketIds.has(m.id))
      });
    }
    
    return days;
  };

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
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">
                Welcome Back
              </h1>
              <p className="text-muted-foreground mt-1">
                Welcome to your trader portal.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground" data-testid="text-past-markets-count">{pastMarketsCount}</span>
                <span className="text-sm text-muted-foreground">markets completed</span>
              </div>
              <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
                Active Trader
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            <Link href="/documents">
              <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col items-center justify-center py-8 border-l-4 border-primary/20" data-testid="link-manage-documents">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-3">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <span className="font-medium text-foreground">Manage Documents</span>
              </Card>
            </Link>
            <Link href="/schedule">
              <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col items-center justify-center py-8 border-l-4 border-primary/20" data-testid="link-full-schedule">
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mb-3">
                  <Calendar className="h-6 w-6 text-purple-600" />
                </div>
                <span className="font-medium text-foreground">Full Schedule</span>
              </Card>
            </Link>
            <Link href="/staff-inductions">
              <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col items-center justify-center py-8 border-l-4 border-primary/20" data-testid="link-staff-inductions">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                </div>
                <span className="font-medium text-foreground">Staff Inductions</span>
              </Card>
            </Link>
            <Link href="/profile">
              <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full flex flex-col items-center justify-center py-8 border-l-4 border-primary/20" data-testid="link-trader-profile">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mb-3">
                  <User className="h-6 w-6 text-orange-600" />
                </div>
                <span className="font-medium text-foreground">Trader Profile</span>
              </Card>
            </Link>
          </div>

          <Link href="/documents">
            <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full border-l-4 border-primary/20" data-testid="link-compliance-status">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Compliance Status</CardTitle>
              <CardDescription>Document completion</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-sm">
                  <span>{completedCount} of {stats.total} completed</span>
                </div>
                <Progress value={progress} className="h-2" />
                <div className="space-y-2 text-sm max-h-32 overflow-y-auto">
                  {DOCUMENT_TYPES.slice(0, 5).map((docType) => {
                    const doc = documents.find(d => d.documentType === docType);
                    const status = doc ? doc.status : 'missing';
                    
                    if (status === 'approved') {
                      return (
                        <div key={docType} className="flex items-center gap-2 text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" /> {DOCUMENT_TYPE_LABELS[docType]}
                        </div>
                      );
                    } else if (status === 'pending') {
                      return (
                        <div key={docType} className="flex items-center gap-2 text-amber-600">
                          <Clock className="h-4 w-4" /> {DOCUMENT_TYPE_LABELS[docType]} (Pending)
                        </div>
                      );
                    } else if (status === 'rejected') {
                      return (
                        <div key={docType} className="flex items-center gap-2 text-red-600">
                          <AlertTriangle className="h-4 w-4" /> {DOCUMENT_TYPE_LABELS[docType]} (Rejected)
                        </div>
                      );
                    } else {
                      return (
                        <div key={docType} className="flex items-center gap-2 text-muted-foreground">
                          <Clock className="h-4 w-4" /> {DOCUMENT_TYPE_LABELS[docType]} (Missing)
                        </div>
                      );
                    }
                  })}
                  {stats.total > 5 && (
                    <span className="text-primary hover:underline text-xs">
                      View all {stats.total} documents...
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
            </Card>
          </Link>
        </div>

        <div className="space-y-4">
          <h2 className="text-2xl font-serif font-bold">Next Market</h2>
          {upcomingMarket ? (
            <Card className="overflow-hidden shadow-md group border-primary/10">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
              <div className="p-6 grid md:grid-cols-[2fr_1fr] gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold text-primary mb-1">{upcomingMarket.name}</h3>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {upcomingMarket.location}
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-4">
                    <div className="bg-muted/50 p-3 rounded-lg border">
                      <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Date</div>
                      <div className="flex items-center gap-2 font-medium">
                        <CalendarDays className="h-4 w-4 text-primary" />
                        {upcomingMarket.date}
                      </div>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg border">
                      <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Status</div>
                      <div className="flex items-center gap-2 font-medium text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                        Confirmed
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center items-start md:items-end gap-3 border-t md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-6">
                  <p className="text-sm text-muted-foreground text-left md:text-right">
                    Please confirm your staff details and equipment for this market day.
                  </p>
                  <Link href={`/market/${upcomingMarket.id}`}>
                    <Button className="w-full md:w-auto shadow-sm group-hover:translate-x-1 transition-transform">
                      Submit Details <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="p-6 text-center text-muted-foreground">
              <p>No upcoming markets scheduled.</p>
              <Link href="/schedule">
                <Button variant="link">View your schedule</Button>
              </Link>
            </Card>
          )}
        </div>

        <Card className="overflow-hidden">
          <CardHeader className={isCalendarExpanded ? "pb-3" : "px-3 py-2 pb-1"}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <CardTitle className={`flex items-center gap-1.5 ${isCalendarExpanded ? "" : "text-sm"}`}>
                  <Calendar className={isCalendarExpanded ? "h-5 w-5" : "h-4 w-4"} />
                  {isCalendarExpanded ? "Market Calendar" : (
                    calendarView === 'week'
                      ? currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                      : currentDate.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                  )}
                </CardTitle>
                {isCalendarExpanded && (
                  <CardDescription>
                    {calendarView === 'week' 
                      ? `Week of ${currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                      : currentDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                    }
                  </CardDescription>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Switch
                  id="show-my-markets"
                  checked={showOnlyMyMarkets}
                  onCheckedChange={setShowOnlyMyMarkets}
                  data-testid="switch-my-markets"
                  className="scale-75"
                />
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
            {isCalendarExpanded && (
              <div className="mb-4 flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary"></div>
                  <span className="text-muted-foreground">Your markets</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-300"></div>
                  <span className="text-muted-foreground">Other markets</span>
                </div>
              </div>
            )}
            
            {calendarView === 'week' ? (
              <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1.5 sm:gap-2" : "gap-1"}`}>
                {weekDays.map((day, index) => {
                  const dayContent = (
                    <div 
                      data-testid={`calendar-day-${index}`}
                      className={`relative flex flex-col items-center rounded-lg transition-all ${
                        isCalendarExpanded ? 'p-1.5 sm:p-3' : 'p-1.5 py-2'
                      } ${
                        day.isToday 
                          ? 'ring-2 ring-primary ring-offset-1' 
                          : ''
                      } ${
                        day.hasMyMarket
                          ? `bg-primary/10 ${isCalendarExpanded ? 'border-2' : 'border'} border-primary`
                          : day.markets.length > 0
                            ? 'bg-gray-100 border border-gray-200'
                            : 'bg-muted/30 hover:bg-muted/50'
                      } ${day.markets.length > 0 ? 'cursor-pointer hover:shadow-md' : ''}`}
                    >
                      <span className="text-[10px] font-medium text-muted-foreground">
                        {day.dayName}
                      </span>
                      <span className={`font-bold ${isCalendarExpanded ? 'text-base sm:text-xl mt-1' : 'text-sm'}`}>
                        {day.dayNumber}
                      </span>
                      {day.markets.length > 0 && (
                        <div className="flex gap-1 mt-0.5">
                          {day.hasMyMarket && (
                            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                          )}
                          {day.hasOtherMarket && (
                            <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                          )}
                        </div>
                      )}
                      {isCalendarExpanded && day.markets.length > 0 && (
                        <span className={`text-[10px] mt-1 text-center truncate w-full ${
                          day.hasMyMarket ? 'text-primary font-medium' : 'text-muted-foreground'
                        }`}>
                          {day.markets[0]?.name}
                        </span>
                      )}
                    </div>
                  );
                  
                  return day.markets.length > 0 ? (
                    <Link key={index} href="/schedule">
                      {dayContent}
                    </Link>
                  ) : (
                    <div key={index}>{dayContent}</div>
                  );
                })}
              </div>
            ) : (
              <div>
                <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1 mb-2" : "gap-0.5 mb-1"}`}>
                  {weekdayHeaders.map((day) => (
                    <div key={day} className={`text-center font-medium text-muted-foreground ${isCalendarExpanded ? 'text-[10px] sm:text-xs py-1 sm:py-2' : 'text-[10px] py-0.5'}`}>
                      <span className="sm:hidden">{day.charAt(0)}</span>
                      <span className="hidden sm:inline">{isCalendarExpanded ? day : day.charAt(0)}</span>
                    </div>
                  ))}
                </div>
                <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-0.5 sm:gap-1" : "gap-0.5"}`}>
                  {monthDays.map((day, index) => {
                    if (day === null) {
                      return <div key={index} className={isCalendarExpanded ? "min-h-[60px]" : "min-h-[28px]"}></div>;
                    }
                    
                    const dayContent = (
                      <div 
                        data-testid={`calendar-month-day-${index}`}
                        className={`relative flex flex-col items-center justify-center rounded transition-all ${
                          isCalendarExpanded ? 'p-1 sm:p-2 min-h-[36px] sm:min-h-[60px] rounded-lg' : 'p-0.5 min-h-[28px]'
                        } ${
                          day.isToday 
                            ? 'ring-2 ring-primary ring-offset-1' 
                            : ''
                        } ${
                          day.hasMyMarket
                            ? 'bg-primary/10 border border-primary'
                            : day.markets.length > 0
                              ? 'bg-gray-100 border border-gray-200'
                              : 'bg-muted/20 hover:bg-muted/40'
                        } ${day.markets.length > 0 ? 'cursor-pointer hover:shadow-md' : ''}`}
                      >
                        <span className={`font-medium leading-none ${isCalendarExpanded ? 'text-sm' : 'text-xs'}`}>
                          {day.dayNumber}
                        </span>
                        {day.markets.length > 0 && (
                          <div className={`flex gap-0.5 ${isCalendarExpanded ? 'mt-1' : 'mt-0.5'}`}>
                            {day.hasMyMarket && (
                              <div className={`rounded-full bg-primary ${isCalendarExpanded ? 'w-1.5 h-1.5' : 'w-1 h-1'}`}></div>
                            )}
                            {day.hasOtherMarket && (
                              <div className={`rounded-full bg-gray-400 ${isCalendarExpanded ? 'w-1.5 h-1.5' : 'w-1 h-1'}`}></div>
                            )}
                          </div>
                        )}
                        {isCalendarExpanded && day.markets.length > 0 && (
                          <span className={`text-[7px] sm:text-[8px] mt-0.5 sm:mt-1 text-center truncate w-full hidden sm:block ${
                            day.hasMyMarket ? 'text-primary font-medium' : 'text-muted-foreground'
                          }`}>
                            {day.markets[0]?.name}
                          </span>
                        )}
                      </div>
                    );
                    
                    return day.markets.length > 0 ? (
                      <Link key={index} href="/schedule">
                        {dayContent}
                      </Link>
                    ) : (
                      <div key={index}>{dayContent}</div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </Layout>
  );
}
