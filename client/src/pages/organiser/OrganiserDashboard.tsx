import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { 
  Users, 
  Calendar, 
  FileCheck, 
  AlertCircle,
  Clock,
  Loader2,
  ExternalLink,
  CheckCircle2,
  FileText,
  UserPlus,
  Upload,
  Bell,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import type { Market, Trader, ComplianceDocument } from "@shared/schema";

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
  timestamp: Date;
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
  const [markets, setMarkets] = useState<Market[]>([]);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [documentStats, setDocumentStats] = useState<DocumentStats>({ pending: 0, expired: 0, approved: 0, total: 0 });
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const organiserId = 'organiser-1';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [marketsRes, tradersRes, statsRes, pendingRes] = await Promise.all([
        fetch(`/api/markets?organiserId=${organiserId}`),
        fetch('/api/traders'),
        fetch('/api/documents/stats'),
        fetch('/api/documents/pending')
      ]);
      
      let tradersData: Trader[] = [];
      let pendingData: PendingDocument[] = [];
      
      if (marketsRes.ok) {
        const marketsData = await marketsRes.json();
        setMarkets(marketsData);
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
      pendingData.slice(0, 5).forEach((doc: PendingDocument, index: number) => {
        activities.push({
          id: `doc-${doc.id}`,
          type: 'document',
          title: 'Document Submitted',
          description: `${doc.trader.businessName} uploaded ${DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}`,
          timestamp: new Date(Date.now() - (index * 3600000)),
          traderId: doc.traderId,
          traderName: doc.trader.businessName
        });
      });
      
      // Add some application activities from traders
      tradersData.slice(0, 3).forEach((trader: Trader, index: number) => {
        activities.push({
          id: `app-${trader.id}`,
          type: 'application',
          title: 'New Application',
          description: `${trader.businessName} applied to join`,
          timestamp: new Date(Date.now() - ((index + 5) * 3600000)),
          traderId: trader.id,
          traderName: trader.businessName
        });
      });
      
      // Sort by timestamp
      activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setActivityFeed(activities.slice(0, 8));
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const totalTraders = traders.length;
  const upcomingEvents = markets.filter(m => m.status === 'upcoming').length;
  

  // Items needing attention
  const attentionItems = documentStats.pending + documentStats.expired;

  // Generate 7-day calendar starting from currentDate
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
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        hasMarket: dayMarkets.length > 0,
        markets: dayMarkets
      });
    }
    return days;
  };

  // Generate month calendar
  const generateMonthCalendar = () => {
    const today = new Date();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    
    const days = [];
    
    // Add empty slots for days before the first of the month
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const dayMarkets = markets.filter(m => {
        const marketDate = new Date(m.date);
        return marketDate.toDateString() === date.toDateString();
      });
      days.push({
        date,
        dayNumber: day,
        isToday: date.toDateString() === today.toDateString(),
        hasMarket: dayMarkets.length > 0,
        markets: dayMarkets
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

  const formatTimeAgo = (date: Date) => {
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
      case 'application': return 'bg-blue-100 text-blue-600';
      case 'document': return 'bg-purple-100 text-purple-600';
      case 'approval': return 'bg-green-100 text-green-600';
      case 'message': return 'bg-amber-100 text-amber-600';
      default: return 'bg-gray-100 text-gray-600';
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
        {/* Hero Welcome Section */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/90 via-primary to-primary/80 p-6 text-white shadow-lg">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yIDItNCAyLTRzMiAyIDIgNC0yIDQtMiA0LTItMi0yLTR6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30"></div>
          <div className="relative">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-serif font-bold">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}!</h1>
                <p className="mt-1 text-white/90">Here's what's happening with your markets today.</p>
              </div>
              <div className="hidden md:flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
                <Calendar className="h-5 w-5" />
                <span className="font-medium">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              </div>
            </div>
            
            {attentionItems > 0 && (
              <div className="mt-4 flex items-center gap-3 bg-white/20 backdrop-blur-sm rounded-lg p-3 w-fit">
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-white/30">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium">You have {attentionItems} items needing attention</p>
                  <p className="text-sm text-white/80">{documentStats.pending} pending approvals, {documentStats.expired} expired documents</p>
                </div>
                <Link href="/organiser/approvals">
                  <Button size="sm" variant="secondary" className="ml-4" data-testid="button-review-now">
                    Review Now
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Gradient Stat Cards - Compact & Clickable */}
        <div className="grid grid-cols-4 gap-3">
          <Link href="/organiser/traders" className="block">
            <Card className="relative overflow-hidden border-0 shadow-sm bg-gradient-to-br from-emerald-500 to-emerald-600 text-white cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all" data-testid="card-total-traders">
              <div className="absolute top-0 right-0 w-12 h-12 bg-white/10 rounded-full -mr-6 -mt-6"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
                <CardTitle className="text-xs font-medium text-white/90">Total Traders</CardTitle>
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center">
                  <Users className="h-3 w-3" />
                </div>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-xl font-bold" data-testid="text-total-traders-count">{totalTraders}</div>
                <p className="text-[10px] text-white/80">Active in your network</p>
              </CardContent>
            </Card>
          </Link>
          
          <Link href="/organiser/approvals" className="block">
            <Card className="relative overflow-hidden border-0 shadow-sm bg-gradient-to-br from-amber-500 to-orange-500 text-white cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all" data-testid="card-pending-approvals">
              <div className="absolute top-0 right-0 w-12 h-12 bg-white/10 rounded-full -mr-6 -mt-6"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
                <CardTitle className="text-xs font-medium text-white/90">Pending Approvals</CardTitle>
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center">
                  <FileCheck className="h-3 w-3" />
                </div>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-xl font-bold" data-testid="text-pending-count">{documentStats.pending}</div>
                <p className="text-[10px] text-white/80">Awaiting your review</p>
              </CardContent>
            </Card>
          </Link>
          
          <Link href="/organiser/events" className="block">
            <Card className="relative overflow-hidden border-0 shadow-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all" data-testid="card-upcoming-events">
              <div className="absolute top-0 right-0 w-12 h-12 bg-white/10 rounded-full -mr-6 -mt-6"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
                <CardTitle className="text-xs font-medium text-white/90">Upcoming Events</CardTitle>
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center">
                  <Calendar className="h-3 w-3" />
                </div>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-xl font-bold" data-testid="text-events-count">{upcomingEvents}</div>
                <p className="text-[10px] text-white/80 truncate">
                  {markets.length > 0 ? `Next: ${markets[0].name}` : 'No events scheduled'}
                </p>
              </CardContent>
            </Card>
          </Link>
          
          <Link href="/organiser/approvals" className="block">
            <Card className="relative overflow-hidden border-0 shadow-sm bg-gradient-to-br from-rose-500 to-red-600 text-white cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all" data-testid="card-compliance-alerts">
              <div className="absolute top-0 right-0 w-12 h-12 bg-white/10 rounded-full -mr-6 -mt-6"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
                <CardTitle className="text-xs font-medium text-white/90">Compliance Alerts</CardTitle>
                <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center">
                  <AlertCircle className="h-3 w-3" />
                </div>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="text-xl font-bold" data-testid="text-expired-count">{documentStats.expired}</div>
                <p className="text-[10px] text-white/80">Expired documents</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Calendar Preview */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">
                  {calendarView === 'week' 
                    ? `Week of ${currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : currentDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
                  }
                </CardTitle>
                <CardDescription>Upcoming market schedule</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={navigatePrevious}
                  data-testid="button-calendar-prev"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Select value={calendarView} onValueChange={(value: 'week' | 'month') => setCalendarView(value)}>
                  <SelectTrigger className="w-[100px]" data-testid="select-calendar-view">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={navigateNext}
                  data-testid="button-calendar-next"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {calendarView === 'week' ? (
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map((day, index) => {
                  const dayContent = (
                    <div 
                      data-testid={`calendar-day-${index}`}
                      className={`relative flex flex-col items-center p-3 rounded-lg transition-all ${
                        day.isToday 
                          ? 'bg-primary text-white shadow-md' 
                          : day.hasMarket 
                            ? 'bg-emerald-50 border-2 border-emerald-200' 
                            : 'bg-muted/30 hover:bg-muted/50'
                      } ${day.hasMarket ? 'cursor-pointer hover:shadow-lg' : ''}`}
                    >
                      <span className={`text-xs font-medium ${day.isToday ? 'text-white/80' : 'text-muted-foreground'}`}>
                        {day.dayName}
                      </span>
                      <span className={`text-xl font-bold mt-1 ${day.isToday ? '' : ''}`}>
                        {day.dayNumber}
                      </span>
                      {day.hasMarket && (
                        <div className={`absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 rounded-full ${
                          day.isToday ? 'bg-white' : 'bg-emerald-500'
                        }`}></div>
                      )}
                      {day.hasMarket && (
                        <span className={`text-[10px] mt-2 text-center truncate w-full ${
                          day.isToday ? 'text-white/90' : 'text-emerald-700'
                        }`}>
                          {day.markets[0]?.name}
                        </span>
                      )}
                    </div>
                  );
                  
                  return day.hasMarket ? (
                    <Link key={index} href="/organiser/events">
                      {dayContent}
                    </Link>
                  ) : (
                    <div key={index}>{dayContent}</div>
                  );
                })}
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {weekdayHeaders.map((day) => (
                    <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {monthDays.map((day, index) => {
                    if (day === null) {
                      return <div key={index} className="min-h-[60px]"></div>;
                    }
                    
                    const dayContent = (
                      <div 
                        data-testid={`calendar-month-day-${index}`}
                        className={`relative flex flex-col items-center justify-center p-2 min-h-[60px] rounded-lg transition-all ${
                          day.isToday 
                            ? 'bg-primary text-white shadow-md' 
                            : day.hasMarket 
                              ? 'bg-emerald-50 border border-emerald-200' 
                              : 'bg-muted/20 hover:bg-muted/40'
                        } ${day.hasMarket ? 'cursor-pointer hover:shadow-md' : ''}`}
                      >
                        <span className={`text-sm font-medium ${day.isToday ? '' : ''}`}>
                          {day.dayNumber}
                        </span>
                        {day.hasMarket && (
                          <div className={`w-1.5 h-1.5 rounded-full mt-1 ${
                            day.isToday ? 'bg-white' : 'bg-emerald-500'
                          }`}></div>
                        )}
                        {day.hasMarket && (
                          <span className={`text-[8px] mt-1 text-center truncate w-full ${
                            day.isToday ? 'text-white/90' : 'text-emerald-700'
                          }`}>
                            {day.markets[0]?.name}
                          </span>
                        )}
                      </div>
                    );
                    
                    return day.hasMarket ? (
                      <Link key={index} href="/organiser/events">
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

        <div className="space-y-6">
            <Card>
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

            {/* Two-Column Pending Approvals */}
            <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-800">
                  <Clock className="h-5 w-5" />
                  Pending Approvals
                </CardTitle>
                <CardDescription className="text-amber-700">Documents waiting for your review</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingDocuments.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-12 w-12 mx-auto text-emerald-500 mb-3" />
                    <p className="text-sm text-muted-foreground">All caught up! No pending approvals.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingDocuments.slice(0, 6).map(doc => (
                      <div 
                        key={doc.id} 
                        className="bg-white rounded-lg border border-amber-200 p-4 shadow-sm hover:shadow-md transition-shadow"
                        data-testid={`card-pending-doc-${doc.id}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-semibold">
                              {doc.trader.businessName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-sm" data-testid={`text-trader-name-${doc.id}`}>{doc.trader.businessName}</p>
                              <p className="text-xs text-muted-foreground">{doc.trader.contactName}</p>
                            </div>
                          </div>
                          <Link href={`/organiser/traders/${doc.traderId}`}>
                            <Button variant="ghost" size="sm" className="text-amber-700 hover:text-amber-900 hover:bg-amber-100" data-testid={`button-view-trader-${doc.traderId}`}>
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                        <div className="mt-3 pt-3 border-t border-amber-100">
                          <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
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
                      <Button variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-100" data-testid="button-view-all-pending">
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
