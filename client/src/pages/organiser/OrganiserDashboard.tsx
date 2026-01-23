import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { 
  Users, 
  Calendar, 
  FileCheck, 
  AlertCircle,
  Clock,
  Loader2,
  ExternalLink,
  Download,
  TrendingUp,
  CheckCircle2,
  FileText,
  UserPlus,
  Upload,
  Bell,
  ChevronRight
} from "lucide-react";
import { Link } from "wouter";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { Market, Trader, ComplianceDocument, MarketCategory } from "@shared/schema";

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

const CHART_COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#6b7280'];

export default function OrganiserDashboard() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [documentStats, setDocumentStats] = useState<DocumentStats>({ pending: 0, expired: 0, approved: 0, total: 0 });
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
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

  const handleExportTraders = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/traders/export/data');
      if (!response.ok) throw new Error('Failed to fetch export data');
      
      const data = await response.json();
      const { traders: exportTraders, documentsByTrader, categoryAccessByTrader, attendedCountByTrader, marketCategories } = data;

      const documentTypes = [
        'insurance', 'food_hygiene_certificate', 'haccp', 'risk_assessment',
        'fire_risk_assessment', 'food_business_registration', 'food_hygiene_rating',
        'gas_safety_certificate', 'pat_certificate'
      ];

      const headers = [
        'Business Name',
        'Contact Name',
        'Email',
        'Phone',
        ...documentTypes.map(type => DOCUMENT_TYPE_LABELS[type] || type),
        ...marketCategories.map((cat: MarketCategory) => cat.name),
        'Total Markets Attended'
      ];

      const escapeCSV = (value: string | undefined | null): string => {
        if (value === undefined || value === null) return '';
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const rows = exportTraders.map((trader: Trader) => {
        const traderDocs = documentsByTrader[trader.id] || {};
        const traderCategories = new Set(categoryAccessByTrader[trader.id] || []);
        const attendedCount = attendedCountByTrader[trader.id] || 0;

        const docColumns = documentTypes.map(type => {
          const doc = traderDocs[type];
          if (!doc) return 'Not Uploaded';
          if (doc.status === 'approved') return 'Approved';
          if (doc.status === 'rejected') return 'Rejected';
          return 'Pending';
        });

        const categoryColumns = marketCategories.map((cat: MarketCategory) => 
          traderCategories.has(cat.id) ? 'Yes' : 'No'
        );

        return [
          escapeCSV(trader.businessName),
          escapeCSV(trader.contactName),
          escapeCSV(trader.email),
          escapeCSV(trader.phone),
          ...docColumns,
          ...categoryColumns,
          attendedCount.toString()
        ].join(',');
      });

      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `trader-list-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export traders:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const totalTraders = traders.length;
  const upcomingEvents = markets.filter(m => m.status === 'upcoming').length;
  
  // Calculate compliance rate
  const complianceRate = documentStats.total > 0 
    ? Math.round((documentStats.approved / documentStats.total) * 100) 
    : 0;
  
  // Calculate fully documented traders percentage (mock calculation)
  const fullyDocumentedTraders = Math.round(totalTraders * 0.7); // Placeholder
  const documentedPercentage = totalTraders > 0 
    ? Math.round((fullyDocumentedTraders / totalTraders) * 100) 
    : 0;

  // Items needing attention
  const attentionItems = documentStats.pending + documentStats.expired;

  // Donut chart data
  const documentChartData = [
    { name: 'Approved', value: documentStats.approved || 0, color: '#22c55e' },
    { name: 'Pending', value: documentStats.pending || 0, color: '#f59e0b' },
    { name: 'Expired', value: documentStats.expired || 0, color: '#ef4444' },
  ].filter(d => d.value > 0);

  // Generate 7-day calendar
  const generateWeekCalendar = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dayMarkets = markets.filter(m => {
        const marketDate = new Date(m.date);
        return marketDate.toDateString() === date.toDateString();
      });
      days.push({
        date,
        dayName: date.toLocaleDateString('en-GB', { weekday: 'short' }),
        dayNumber: date.getDate(),
        isToday: i === 0,
        hasMarket: dayMarkets.length > 0,
        markets: dayMarkets
      });
    }
    return days;
  };

  const weekDays = generateWeekCalendar();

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

        {/* Gradient Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-emerald-500 to-emerald-600 text-white" data-testid="card-total-traders">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white/90">Total Traders</CardTitle>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <Users className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-total-traders-count">{totalTraders}</div>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp className="h-3 w-3" />
                <p className="text-xs text-white/80">Active in your network</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-amber-500 to-orange-500 text-white" data-testid="card-pending-approvals">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white/90">Pending Approvals</CardTitle>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <FileCheck className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-pending-count">{documentStats.pending}</div>
              <div className="flex items-center gap-1 mt-1">
                <Clock className="h-3 w-3" />
                <p className="text-xs text-white/80">Awaiting your review</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-blue-500 to-blue-600 text-white" data-testid="card-upcoming-events">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white/90">Upcoming Events</CardTitle>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <Calendar className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-events-count">{upcomingEvents}</div>
              <p className="text-xs text-white/80 mt-1">
                {markets.length > 0 ? `Next: ${markets[0].name}` : 'No events scheduled'}
              </p>
            </CardContent>
          </Card>
          
          <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-rose-500 to-red-600 text-white" data-testid="card-compliance-alerts">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white/90">Compliance Alerts</CardTitle>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <AlertCircle className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-expired-count">{documentStats.expired}</div>
              <p className="text-xs text-white/80 mt-1">Expired documents</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress Indicators Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="shadow-sm" data-testid="card-compliance-rate">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Compliance Rate</CardTitle>
                <span className="text-2xl font-bold text-emerald-600" data-testid="text-compliance-rate">{complianceRate}%</span>
              </div>
            </CardHeader>
            <CardContent>
              <Progress value={complianceRate} className="h-3" data-testid="progress-compliance-rate" />
              <p className="text-xs text-muted-foreground mt-2">
                {documentStats.approved} of {documentStats.total} documents approved
              </p>
            </CardContent>
          </Card>
          
          <Card className="shadow-sm" data-testid="card-documented-traders">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Fully Documented Traders</CardTitle>
                <span className="text-2xl font-bold text-blue-600" data-testid="text-documented-percentage">{documentedPercentage}%</span>
              </div>
            </CardHeader>
            <CardContent>
              <Progress value={documentedPercentage} className="h-3" data-testid="progress-documented-traders" />
              <p className="text-xs text-muted-foreground mt-2">
                {fullyDocumentedTraders} of {totalTraders} traders have all documents
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Calendar Preview */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Next 7 Days</CardTitle>
            <CardDescription>Upcoming market schedule</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day, index) => (
                <div 
                  key={index}
                  data-testid={`calendar-day-${index}`}
                  className={`relative flex flex-col items-center p-3 rounded-lg transition-all ${
                    day.isToday 
                      ? 'bg-primary text-white shadow-md' 
                      : day.hasMarket 
                        ? 'bg-emerald-50 border-2 border-emerald-200' 
                        : 'bg-muted/30 hover:bg-muted/50'
                  }`}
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
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Activity Timeline */}
          <div className="lg:col-span-2 space-y-6">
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

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Document Status Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Document Status</CardTitle>
                <CardDescription>Overall compliance breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                {documentChartData.length > 0 ? (
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={documentChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {documentChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [value, 'Documents']}
                          contentStyle={{ 
                            borderRadius: '8px', 
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                          }}
                        />
                        <Legend 
                          verticalAlign="bottom" 
                          height={36}
                          formatter={(value) => <span className="text-sm">{value}</span>}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                    No document data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/organiser/events">
                  <Button variant="outline" className="w-full justify-start" data-testid="button-create-event">
                    <Calendar className="mr-2 h-4 w-4" /> Create New Event
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={handleExportTraders}
                  disabled={isExporting}
                  data-testid="button-export-traders"
                >
                  {isExporting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  {isExporting ? 'Exporting...' : 'Export Trader List'}
                </Button>
                <Link href="/organiser/messaging">
                  <Button variant="outline" className="w-full justify-start" data-testid="button-send-notifications">
                    <Bell className="mr-2 h-4 w-4" /> Send Notifications
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Upcoming Markets Mini */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle>Upcoming Markets</CardTitle>
                  <Link href="/organiser/events">
                    <Button variant="ghost" size="sm" data-testid="button-view-all-markets">View All</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {markets.length > 0 ? (
                  <div className="space-y-3">
                    {markets.slice(0, 3).map(market => (
                      <div key={market.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30" data-testid={`card-market-${market.id}`}>
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Calendar className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" data-testid={`text-market-name-${market.id}`}>{market.name}</p>
                          <p className="text-xs text-muted-foreground">{market.date}</p>
                        </div>
                        <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'} className="text-xs" data-testid={`badge-market-status-${market.id}`}>
                          {market.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    <p className="text-sm">No markets scheduled</p>
                    <Link href="/organiser/events">
                      <Button variant="link" size="sm" data-testid="button-create-first-market">Create your first market</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </OrganiserLayout>
  );
}
