import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  ClipboardCheck, 
  Users, 
  Camera, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  MapPin,
  Cloud,
  Wind,
  ArrowRight,
  Loader2
} from "lucide-react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, MarketCategory } from "@shared/schema";

export default function MarketManagerDashboard() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const basePath = `/market-manager/${marketId}`;

  const { data: market, isLoading: marketLoading } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const { data: category } = useQuery<MarketCategory>({
    queryKey: ["/api/market-categories", market?.categoryId],
    queryFn: async () => {
      const res = await fetch(`/api/market-categories/${market?.categoryId}`);
      if (!res.ok) throw new Error("Failed to fetch category");
      return res.json();
    },
    enabled: !!market?.categoryId,
  });

  const stats = {
    tradersCheckedIn: 0,
    totalTraders: market?.capacity ? parseInt(market.capacity, 10) : 0,
    openingComplete: false,
    closingComplete: false,
    photosToday: 0,
    incidentsToday: 0,
  };

  const recentActivity = [
    { time: "09:45", action: "Trader check-in", detail: "Waiting for check-ins", type: "checkin" },
    { time: "09:30", action: "Photo uploaded", detail: "Main entrance setup", type: "photo" },
    { time: "09:15", action: "Opening check completed", detail: "All items verified", type: "check" },
    { time: "09:00", action: "Market opened", detail: market?.name || "Today's market", type: "open" },
    { time: "08:45", action: "Weather note added", detail: "Check weather conditions", type: "note" },
  ];

  const pendingTraders = [
    { name: "Mike's Vintage Records", stall: "B05", status: "not-arrived" },
    { name: "Green Fingers Plants", stall: "C08", status: "not-arrived" },
    { name: "Artisan Cheese Co", stall: "A03", status: "not-arrived" },
  ];

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Good morning, Jamie
            </h1>
            <p className="text-muted-foreground mt-1">Here's what's happening at today's market</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
              <Cloud className="h-4 w-4" />
              <span>18°C</span>
              <Wind className="h-4 w-4 ml-1" />
              <span>Light breeze</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted text-muted-foreground border">
              <MapPin className="h-4 w-4" />
              <span>{category?.location || market?.name || "Loading..."}</span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Traders Today</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-traders-count">
                    {stats.tradersCheckedIn}/{stats.totalTraders}
                  </p>
                  <p className="text-sm text-primary mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    75% checked in
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Opening Checks</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-opening-status">
                    {stats.openingComplete ? "Done" : "Pending"}
                  </p>
                  <p className="text-sm text-primary mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed at 9:15
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <ClipboardCheck className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Photos Today</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-photos-count">
                    {stats.photosToday}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Last: 15 min ago
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-violet-100 flex items-center justify-center">
                  <Camera className="h-6 w-6 text-violet-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Incidents</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-incidents-count">
                    {stats.incidentsToday}
                  </p>
                  <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    1 minor issue
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trader Check-in Progress */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">Trader Check-In Progress</CardTitle>
                <Link href={`${basePath}/traders`}>
                  <Button variant="ghost" size="sm" className="text-primary" data-testid="button-view-all-traders">
                    View All <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Progress value={75} className="h-3 flex-1" />
                  <span className="text-sm font-medium text-muted-foreground min-w-[60px]">75%</span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 py-4 border-t">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-primary">24</p>
                    <p className="text-sm text-muted-foreground">Checked In</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-amber-600">5</p>
                    <p className="text-sm text-muted-foreground">Expected</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">3</p>
                    <p className="text-sm text-muted-foreground">Not Arrived</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Pending Arrivals:</p>
                  {pendingTraders.map((trader, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100"
                      data-testid={`card-pending-trader-${idx}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md bg-amber-100 flex items-center justify-center">
                          <Clock className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{trader.name}</p>
                          <p className="text-sm text-muted-foreground">Stall {trader.stall}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50">
                        Not Arrived
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex gap-3" data-testid={`card-activity-${idx}`}>
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        activity.type === 'checkin' ? 'bg-primary/10' :
                        activity.type === 'photo' ? 'bg-violet-100' :
                        activity.type === 'check' ? 'bg-blue-100' :
                        activity.type === 'open' ? 'bg-green-100' : 'bg-muted'
                      }`}>
                        {activity.type === 'checkin' && <Users className="h-4 w-4 text-primary" />}
                        {activity.type === 'photo' && <Camera className="h-4 w-4 text-violet-600" />}
                        {activity.type === 'check' && <ClipboardCheck className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'open' && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                        {activity.type === 'note' && <Clock className="h-4 w-4 text-muted-foreground" />}
                      </div>
                      {idx < recentActivity.length - 1 && (
                        <div className="absolute left-4 top-8 w-px h-full bg-border" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground text-sm">{activity.action}</p>
                        <span className="text-xs text-muted-foreground">{activity.time}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{activity.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href={`${basePath}/traders`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-primary text-primary-foreground" data-testid="card-quick-checkin">
              <CardContent className="p-6">
                <Users className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Check In Trader</p>
                <p className="text-sm opacity-80 mt-1">8 traders remaining</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/photos`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-violet-600 text-white" data-testid="card-quick-photo">
              <CardContent className="p-6">
                <Camera className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Upload Photo</p>
                <p className="text-sm opacity-80 mt-1">Document the day</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/diary`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-blue-600 text-white" data-testid="card-quick-diary">
              <CardContent className="p-6">
                <CheckCircle2 className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Add Diary Entry</p>
                <p className="text-sm opacity-80 mt-1">Log an incident</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/closing`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-amber-500 text-white" data-testid="card-quick-closing">
              <CardContent className="p-6">
                <ClipboardCheck className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Closing Checks</p>
                <p className="text-sm opacity-80 mt-1">End of day tasks</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
