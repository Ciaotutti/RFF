import './_group.css';
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Calendar,
  Clock,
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

const mockMarkets = [
  { id: '1', name: 'Saturday Market', date: new Date(Date.now() + 86400000 * 2).toISOString(), status: 'upcoming' },
  { id: '2', name: 'Midweek Market', date: new Date(Date.now() + 86400000 * 5).toISOString(), status: 'upcoming' },
  { id: '3', name: 'Sunday Special', date: new Date().toISOString(), status: 'upcoming' },
];

const mockDocumentStats = { pending: 5, expired: 2, approved: 18, total: 25 };

const mockActivityFeed = [
  { id: '1', type: 'document' as const, title: 'Document Submitted', description: 'Rolling Dough Bakery uploaded Food Hygiene Certificate', timestamp: new Date(Date.now() - 1800000) },
  { id: '2', type: 'application' as const, title: 'New Application', description: 'Green Goddess Café applied to join', timestamp: new Date(Date.now() - 7200000) },
  { id: '3', type: 'document' as const, title: 'Document Submitted', description: 'Smoke & Flame BBQ uploaded Insurance', timestamp: new Date(Date.now() - 14400000) },
  { id: '4', type: 'approval' as const, title: 'Document Approved', description: "Fresh Harvest Farm's Risk Assessment approved", timestamp: new Date(Date.now() - 21600000) },
  { id: '5', type: 'application' as const, title: 'New Application', description: 'Artisan Bread Co. applied to join', timestamp: new Date(Date.now() - 28800000) },
];

const formatTimeAgo = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffMs / 86400000)}d ago`;
};

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'application': return <UserPlus className="h-4 w-4" />;
    case 'document': return <Upload className="h-4 w-4" />;
    case 'approval': return <CheckCircle2 className="h-4 w-4" />;
    default: return <FileText className="h-4 w-4" />;
  }
};

const getActivityColor = (type: string) => {
  switch (type) {
    case 'application': return 'bg-primary/10 text-primary';
    case 'document': return 'bg-secondary/15 text-secondary';
    case 'approval': return 'bg-primary/10 text-primary';
    default: return 'bg-muted text-muted-foreground';
  }
};

function SimpleSidebar() {
  const navItems = [
    { label: "Overview", active: true },
    { label: "Traders" },
    { label: "Market Categories" },
    { label: "Market Schedule" },
    { label: "Stall Map" },
    { label: "Waitlist", badge: 3 },
    { label: "Messaging", badge: 2 },
    { label: "Approvals" },
    { label: "Scorecards" },
    { label: "Staffing" },
  ];

  return (
    <aside className="w-64 bg-[hsl(140,35%,25%)] text-white flex-shrink-0 flex flex-col">
      <div className="p-6 border-b border-white/10">
        <h1 className="font-['Playfair_Display'] text-2xl font-bold tracking-tight flex items-center gap-2">
          <img src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" alt="Logo" className="h-8 w-8 brightness-0 invert" />
          <span className="leading-none">Real Food<br/><span className="text-sm font-['Inter'] font-normal opacity-80 text-[hsl(35,60%,60%)]">Organiser</span></span>
        </h1>
      </div>
      <nav className="flex-1 overflow-auto p-4 space-y-1">
        {navItems.map((item) => (
          <div key={item.label} className={`flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium ${item.active ? 'bg-[hsl(35,60%,60%)] text-white shadow-sm' : 'text-white/80 hover:bg-[hsl(140,30%,30%)]'}`}>
            {item.label}
            {item.badge && <Badge className="ml-auto bg-amber-500 hover:bg-amber-600 text-white border-0">{item.badge}</Badge>}
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-3 rounded-md bg-white/5">
          <div className="h-8 w-8 rounded-full bg-[hsl(35,60%,60%)] text-white flex items-center justify-center font-bold text-sm">JD</div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">Jane Doe</p>
            <p className="text-sm opacity-70 truncate">jane@realfood.co.uk</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function Current() {
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);

  const totalTraders = 24;
  const upcomingEvents = mockMarkets.filter(m => m.status === 'upcoming').length;
  const attentionItems = mockDocumentStats.pending + mockDocumentStats.expired;

  const navigatePrevious = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') newDate.setDate(newDate.getDate() - 7);
    else newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const navigateNext = () => {
    const newDate = new Date(currentDate);
    if (calendarView === 'week') newDate.setDate(newDate.getDate() + 7);
    else newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const generateWeekCalendar = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(currentDate);
      date.setDate(currentDate.getDate() + i);
      const hasMarket = mockMarkets.some(m => new Date(m.date).toDateString() === date.toDateString());
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: date.toDateString() === today.toDateString(),
        hasMarket,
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
    const days: (null | { date: Date; dayNumber: number; isToday: boolean; hasMarket: boolean })[] = [];
    for (let i = 0; i < startDayOfWeek; i++) days.push(null);
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const hasMarket = mockMarkets.some(m => new Date(m.date).toDateString() === date.toDateString());
      days.push({ date, dayNumber: day, isToday: date.toDateString() === today.toDateString(), hasMarket });
    }
    return days;
  };

  const weekDays = generateWeekCalendar();
  const monthDays = generateMonthCalendar();
  const weekdayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="min-h-screen bg-[hsl(40,10%,94%)]/40 flex font-['Inter']">
      <SimpleSidebar />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="min-h-16 bg-gradient-to-r from-[hsl(140,35%,25%)] to-[hsl(140,35%,25%)]/85 flex items-center justify-between px-8 shadow-md">
          <div className="relative w-96">
            <input placeholder="Search traders, documents, or events..." className="w-full pl-9 pr-4 py-2 bg-white/15 border border-white/20 rounded-md text-white placeholder:text-white/50 text-sm" />
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20"><Bell className="h-5 w-5" /></Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8 bg-[hsl(40,10%,94%)]/40">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-end justify-between rounded-xl px-6 py-5 bg-primary">
              <div>
                <h1 className="text-2xl font-['Playfair_Display'] font-bold text-primary-foreground">
                  Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, Jane
                </h1>
                <p className="mt-0.5 text-sm text-primary-foreground/70">Here's what's happening with your markets today.</p>
              </div>
              <p className="text-sm text-primary-foreground/70">
                {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>

            {attentionItems > 0 && (
              <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3">
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-amber-100 text-amber-700 shrink-0">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-amber-900">{attentionItems} items needing attention</p>
                  <p className="text-xs text-amber-700">{mockDocumentStats.pending} pending approvals, {mockDocumentStats.expired} expired documents</p>
                </div>
                <Button size="sm" className="bg-primary hover:bg-primary/90">
                  Review Now <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="shadow-sm border border-primary/15 bg-primary/[0.04] border-t-[3px] border-t-primary/40">
                <CardContent className="p-5">
                  <div className="text-2xl font-bold text-primary">{totalTraders}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">Total Traders</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm border border-secondary/20 bg-secondary/[0.06] border-t-[3px] border-t-secondary/50">
                <CardContent className="p-5">
                  <div className="text-2xl font-bold text-secondary">{mockDocumentStats.pending}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending Approvals</p>
                </CardContent>
              </Card>
              <Card className="shadow-sm border border-chart-3/15 bg-chart-3/[0.04] border-t-[3px] border-t-chart-3/40">
                <CardContent className="p-5">
                  <div className="text-2xl font-bold text-chart-3">{upcomingEvents}</div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">Next: Saturday Market</p>
                </CardContent>
              </Card>
              <Card className={`shadow-sm border border-t-[3px] ${mockDocumentStats.expired > 0 ? 'border-destructive/20 bg-destructive/[0.04] border-t-destructive/40' : 'border-chart-4/15 bg-chart-4/[0.04] border-t-chart-4/40'}`}>
                <CardContent className="p-5">
                  <div className={`text-2xl font-bold ${mockDocumentStats.expired > 0 ? 'text-destructive' : 'text-chart-4'}`}>{mockDocumentStats.expired}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">Compliance Alerts</p>
                </CardContent>
              </Card>
            </div>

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
                    {isCalendarExpanded && <CardDescription>Upcoming market schedule</CardDescription>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={navigatePrevious}><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={navigateNext}><ChevronRight className="h-4 w-4" /></Button>
                    <Select value={calendarView} onValueChange={(v: 'week' | 'month') => setCalendarView(v)}>
                      <SelectTrigger className={isCalendarExpanded ? "w-[100px]" : "w-[70px] h-7 text-xs"}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="week">Week</SelectItem>
                        <SelectItem value="month">Month</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsCalendarExpanded(!isCalendarExpanded)}>
                      {isCalendarExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className={isCalendarExpanded ? "" : "px-3 pt-0 pb-2"}>
                {calendarView === 'week' ? (
                  <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-2" : "gap-1"}`}>
                    {weekDays.map((day, i) => (
                      <div key={i} className={`relative flex flex-col items-center rounded-lg transition-all ${isCalendarExpanded ? 'p-3' : 'p-1.5 py-2'} ${day.isToday ? 'bg-primary text-white shadow-md' : day.hasMarket ? `bg-primary/5 ${isCalendarExpanded ? 'border-2' : 'border'} border-primary/20` : 'bg-muted/30 hover:bg-muted/50'}`}>
                        <span className={`font-medium ${isCalendarExpanded ? 'text-xs' : 'text-[10px]'} ${day.isToday ? 'text-white/80' : 'text-muted-foreground'}`}>{day.dayName}</span>
                        <span className={`font-bold ${isCalendarExpanded ? 'text-xl mt-1' : 'text-sm'}`}>{day.dayNumber}</span>
                        {day.hasMarket && <div className={`${isCalendarExpanded ? 'absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2' : 'w-1.5 h-1.5 mt-0.5'} rounded-full ${day.isToday ? 'bg-white' : 'bg-primary'}`} />}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>
                    <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1 mb-2" : "gap-0.5 mb-1"}`}>
                      {weekdayHeaders.map(d => (
                        <div key={d} className={`text-center font-medium text-muted-foreground ${isCalendarExpanded ? 'text-xs py-2' : 'text-[10px] py-0.5'}`}>{isCalendarExpanded ? d : d.charAt(0)}</div>
                      ))}
                    </div>
                    <div className={`grid grid-cols-7 ${isCalendarExpanded ? "gap-1" : "gap-0.5"}`}>
                      {monthDays.map((day, i) => {
                        if (!day) return <div key={i} className={isCalendarExpanded ? "min-h-[60px]" : "min-h-[28px]"} />;
                        return (
                          <div key={i} className={`relative flex flex-col items-center justify-center rounded transition-all ${isCalendarExpanded ? 'p-2 min-h-[60px] rounded-lg' : 'p-0.5 min-h-[28px]'} ${day.isToday ? 'bg-primary text-white shadow-md' : day.hasMarket ? 'bg-primary/5 border border-primary/20' : 'bg-muted/20 hover:bg-muted/40'}`}>
                            <span className={`font-medium leading-none ${isCalendarExpanded ? 'text-sm' : 'text-xs'}`}>{day.dayNumber}</span>
                            {day.hasMarket && <div className={`rounded-full mt-px ${isCalendarExpanded ? 'w-1.5 h-1.5 mt-1' : 'w-1 h-1'} ${day.isToday ? 'bg-white' : 'bg-primary'}`} />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-secondary/40">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2"><Clock className="h-5 w-5" /> Recent Activity</CardTitle>
                <CardDescription>Latest updates across your markets</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockActivityFeed.map(activity => (
                    <div key={activity.id} className="flex items-start gap-3 py-2 border-b last:border-0 border-muted/50">
                      <div className={`flex items-center justify-center h-8 w-8 rounded-full shrink-0 ${getActivityColor(activity.type)}`}>
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{activity.title}</p>
                        <p className="text-xs text-muted-foreground">{activity.description}</p>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">{formatTimeAgo(activity.timestamp)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
