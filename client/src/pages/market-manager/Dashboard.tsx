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
  ArrowRight
} from "lucide-react";
import { Link } from "wouter";

export default function MarketManagerDashboard() {
  const stats = {
    tradersCheckedIn: 24,
    totalTraders: 32,
    openingComplete: true,
    closingComplete: false,
    photosToday: 8,
    incidentsToday: 1,
  };

  const recentActivity = [
    { time: "09:45", action: "Trader check-in", detail: "Sarah's Sourdough - Stall A12", type: "checkin" },
    { time: "09:30", action: "Photo uploaded", detail: "Main entrance setup", type: "photo" },
    { time: "09:15", action: "Opening check completed", detail: "All 12 items verified", type: "check" },
    { time: "09:00", action: "Market opened", detail: "Camden Sunday Market", type: "open" },
    { time: "08:45", action: "Weather note added", detail: "Light rain expected after 2pm", type: "note" },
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
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Good morning, Jamie
            </h1>
            <p className="text-slate-500 mt-1">Here's what's happening at today's market</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-blue-700">
              <Cloud className="h-4 w-4" />
              <span>18°C</span>
              <Wind className="h-4 w-4 ml-1" />
              <span>Light breeze</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700">
              <MapPin className="h-4 w-4" />
              <span>Camden Lock</span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Traders Today</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-traders-count">
                    {stats.tradersCheckedIn}/{stats.totalTraders}
                  </p>
                  <p className="text-sm text-emerald-600 mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    75% checked in
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  <Users className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Opening Checks</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-opening-status">
                    {stats.openingComplete ? "Done" : "Pending"}
                  </p>
                  <p className="text-sm text-emerald-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed at 9:15
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                  <ClipboardCheck className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Photos Today</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-photos-count">
                    {stats.photosToday}
                  </p>
                  <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Last: 15 min ago
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
                  <Camera className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Incidents</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-incidents-count">
                    {stats.incidentsToday}
                  </p>
                  <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    1 minor issue
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                  <AlertTriangle className="h-7 w-7 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trader Check-in Progress */}
          <Card className="lg:col-span-2 border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">Trader Check-In Progress</CardTitle>
                <Link href="/market-manager/traders">
                  <Button variant="ghost" size="sm" className="text-emerald-600 hover:text-emerald-700" data-testid="button-view-all-traders">
                    View All <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Progress value={75} className="h-3 flex-1" />
                  <span className="text-sm font-medium text-slate-700 min-w-[60px]">75%</span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 py-4 border-t border-slate-100">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-600">24</p>
                    <p className="text-sm text-slate-500">Checked In</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-amber-600">5</p>
                    <p className="text-sm text-slate-500">Expected</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">3</p>
                    <p className="text-sm text-slate-500">Not Arrived</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700">Pending Arrivals:</p>
                  {pendingTraders.map((trader, idx) => (
                    <div 
                      key={idx} 
                      className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100"
                      data-testid={`card-pending-trader-${idx}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                          <Clock className="h-4 w-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{trader.name}</p>
                          <p className="text-sm text-slate-500">Stall {trader.stall}</p>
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
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex gap-3" data-testid={`card-activity-${idx}`}>
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        activity.type === 'checkin' ? 'bg-emerald-100' :
                        activity.type === 'photo' ? 'bg-violet-100' :
                        activity.type === 'check' ? 'bg-blue-100' :
                        activity.type === 'open' ? 'bg-green-100' : 'bg-slate-100'
                      }`}>
                        {activity.type === 'checkin' && <Users className="h-4 w-4 text-emerald-600" />}
                        {activity.type === 'photo' && <Camera className="h-4 w-4 text-violet-600" />}
                        {activity.type === 'check' && <ClipboardCheck className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'open' && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                        {activity.type === 'note' && <Clock className="h-4 w-4 text-slate-600" />}
                      </div>
                      {idx < recentActivity.length - 1 && (
                        <div className="absolute left-4 top-8 w-px h-full bg-slate-200" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-900 text-sm">{activity.action}</p>
                        <span className="text-xs text-slate-400">{activity.time}</span>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">{activity.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href="/market-manager/traders">
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-br from-emerald-500 to-teal-600 cursor-pointer hover:shadow-xl hover:shadow-emerald-500/30 transition-all duration-300 hover:-translate-y-1" data-testid="card-quick-checkin">
              <CardContent className="p-6">
                <Users className="h-8 w-8 text-white/90 mb-3" />
                <p className="font-semibold text-white">Check In Trader</p>
                <p className="text-sm text-white/70 mt-1">8 traders remaining</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/market-manager/photos">
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-br from-violet-500 to-purple-600 cursor-pointer hover:shadow-xl hover:shadow-violet-500/30 transition-all duration-300 hover:-translate-y-1" data-testid="card-quick-photo">
              <CardContent className="p-6">
                <Camera className="h-8 w-8 text-white/90 mb-3" />
                <p className="font-semibold text-white">Upload Photo</p>
                <p className="text-sm text-white/70 mt-1">Document the day</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/market-manager/diary">
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-br from-blue-500 to-indigo-600 cursor-pointer hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-300 hover:-translate-y-1" data-testid="card-quick-diary">
              <CardContent className="p-6">
                <CheckCircle2 className="h-8 w-8 text-white/90 mb-3" />
                <p className="font-semibold text-white">Add Diary Entry</p>
                <p className="text-sm text-white/70 mt-1">Log an incident</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/market-manager/closing">
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-gradient-to-br from-amber-500 to-orange-600 cursor-pointer hover:shadow-xl hover:shadow-amber-500/30 transition-all duration-300 hover:-translate-y-1" data-testid="card-quick-closing">
              <CardContent className="p-6">
                <ClipboardCheck className="h-8 w-8 text-white/90 mb-3" />
                <p className="font-semibold text-white">Closing Checks</p>
                <p className="text-sm text-white/70 mt-1">End of day tasks</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
