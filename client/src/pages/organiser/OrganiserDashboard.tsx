import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockMarkets, mockTraders } from "@/lib/mockData";
import { 
  Users, 
  Calendar, 
  FileCheck, 
  AlertCircle,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock
} from "lucide-react";
import { Link } from "wouter";

export default function OrganiserDashboard() {
  const totalTraders = mockTraders.length;
  const pendingApprovals = mockTraders.filter(t => t.documents.ramsStatus === 'pending' || t.documents.pliStatus === 'pending').length;
  const upcomingEvents = mockMarkets.filter(m => m.status === 'upcoming').length;
  const expiringDocs = mockTraders.filter(t => t.documents.pliStatus === 'expired').length;

  return (
    <OrganiserLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of market operations and compliance.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Traders</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTraders}</div>
              <p className="text-xs text-muted-foreground">+2 from last month</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <FileCheck className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">{pendingApprovals}</div>
              <p className="text-xs text-muted-foreground">RAMS & PLI reviews needed</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming Events</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcomingEvents}</div>
              <p className="text-xs text-muted-foreground">Next: {mockMarkets[0].nextDate}</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Compliance Alert</CardTitle>
              <AlertCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{expiringDocs}</div>
              <p className="text-xs text-muted-foreground">Expired documents</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area - Left */}
          <div className="lg:col-span-2 space-y-8">
            {/* Upcoming Markets */}
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Markets</CardTitle>
                <CardDescription>Capacity and booking status for next 7 days.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {mockMarkets.slice(0, 3).map(market => (
                    <div key={market.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                      <div>
                        <h3 className="font-semibold">{market.name}</h3>
                        <p className="text-sm text-muted-foreground">{market.nextDate} • {market.location}</p>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="text-sm font-medium">{market.booked}/{market.capacity}</span>
                          <p className="text-xs text-muted-foreground">Booked</p>
                        </div>
                        <div className="h-10 w-10 rounded-full border-2 border-primary flex items-center justify-center text-xs font-bold text-primary">
                          {Math.round((market.booked / market.capacity) * 100)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6">
                  <Link href="/organiser/events">
                    <Button variant="outline" className="w-full">View All Events</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recent Registrations */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Trader Applications</CardTitle>
                <CardDescription>New traders waiting for review.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockTraders.filter(t => t.status === 'pending').map(trader => (
                    <div key={trader.id} className="flex items-center justify-between bg-muted/30 p-3 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                          {trader.businessName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">{trader.businessName}</p>
                          <p className="text-xs text-muted-foreground">{trader.category} • {trader.contactName}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                         <Button size="sm" variant="outline">Review</Button>
                         <Button size="sm">Approve</Button>
                      </div>
                    </div>
                  ))}
                  {mockTraders.filter(t => t.status === 'pending').length === 0 && (
                     <div className="text-center py-4 text-muted-foreground">No pending applications.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Area - Right */}
          <div className="space-y-8">
            {/* Action Items / Approvals */}
            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-800">
                  <Clock className="h-5 w-5" />
                  Pending Approvals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {mockTraders
                  .filter(t => t.documents.ramsStatus === 'pending')
                  .slice(0, 3)
                  .map(trader => (
                    <div key={trader.id} className="bg-white p-3 rounded-md shadow-sm border border-amber-100">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium text-sm">{trader.businessName}</span>
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px]">RAMS</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">Submitted Risk Assessment needs review.</p>
                      <Link href={`/organiser/traders/${trader.id}`}>
                        <Button size="sm" variant="secondary" className="w-full h-7 text-xs">Review Document</Button>
                      </Link>
                    </div>
                  ))
                }
              </CardContent>
            </Card>

            {/* Quick Actions */}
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
                <Button variant="outline" className="w-full justify-start">
                  <Users className="mr-2 h-4 w-4" /> Export Trader List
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
