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
  Download
} from "lucide-react";
import { Link } from "wouter";
import type { Market, Trader, ComplianceDocument, MarketCategory } from "@shared/schema";

interface PendingDocument extends ComplianceDocument {
  trader: Trader;
}

interface DocumentStats {
  pending: number;
  expired: number;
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
  const [documentStats, setDocumentStats] = useState<DocumentStats>({ pending: 0, expired: 0 });
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);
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
      
      if (marketsRes.ok) {
        const marketsData = await marketsRes.json();
        setMarkets(marketsData);
      }
      if (tradersRes.ok) {
        const tradersData = await tradersRes.json();
        setTraders(tradersData);
      }
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setDocumentStats(statsData);
      }
      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingDocuments(pendingData);
      }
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
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of market operations and compliance.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Traders</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTraders}</div>
              <p className="text-xs text-muted-foreground">Registered traders</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <FileCheck className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">{documentStats.pending}</div>
              <p className="text-xs text-muted-foreground">Documents awaiting review</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming Events</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcomingEvents}</div>
              <p className="text-xs text-muted-foreground">{markets.length > 0 ? `Next: ${markets[0].date}` : 'No events scheduled'}</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Compliance Alert</CardTitle>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{documentStats.expired}</div>
              <p className="text-xs text-muted-foreground">Expired documents</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Markets</CardTitle>
                <CardDescription>Your scheduled market events.</CardDescription>
              </CardHeader>
              <CardContent>
                {markets.length > 0 ? (
                  <div className="space-y-6">
                    {markets.slice(0, 3).map(market => (
                      <div key={market.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                        <div>
                          <h3 className="font-semibold">{market.name}</h3>
                          <p className="text-sm text-muted-foreground">{market.date} - {market.location}</p>
                        </div>
                        <div className="flex items-center gap-4 text-right">
                          <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'}>
                            {market.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No markets created yet.</p>
                    <Link href="/organiser/events">
                      <Button variant="link">Create your first market</Button>
                    </Link>
                  </div>
                )}
                {markets.length > 0 && (
                  <div className="mt-6">
                    <Link href="/organiser/events">
                      <Button variant="outline" className="w-full">View All Events</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Trader Applications</CardTitle>
                <CardDescription>New traders waiting for review.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4 text-muted-foreground">No pending applications.</div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-800">
                  <Clock className="h-5 w-5" />
                  Pending Approvals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {pendingDocuments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No pending approvals at this time.</p>
                ) : (
                  <>
                    {pendingDocuments.slice(0, 5).map(doc => (
                      <div key={doc.id} className="flex items-start justify-between border-b border-amber-200 pb-3 last:border-0 last:pb-0">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-amber-900">{doc.trader.businessName}</p>
                          <p className="text-xs text-amber-700">{DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}</p>
                        </div>
                        <Link href={`/organiser/traders/${doc.traderId}`}>
                          <Button variant="ghost" size="sm" className="text-amber-700 hover:text-amber-900 hover:bg-amber-100">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    ))}
                    {pendingDocuments.length > 5 && (
                      <p className="text-xs text-amber-600 text-center">
                        +{pendingDocuments.length - 5} more pending
                      </p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/organiser/events">
                  <Button variant="outline" className="w-full justify-start">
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
                <Button variant="outline" className="w-full justify-start">
                  <AlertCircle className="mr-2 h-4 w-4" /> Send Compliance Reminders
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </OrganiserLayout>
  );
}
