import './_group.css';
import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Search,
  Star,
  UserCheck,
  Shield,
  ChevronRight,
  ArrowUpDown,
  Bell,
} from "lucide-react";

interface TraderScorecard {
  id: string;
  businessName: string;
  contactName: string;
  attendance: { total: number; onTime: number; late: number; noShow: number; rate: number };
  compliance: { total: number; approved: number; expired: number; rate: number };
  feedback: { count: number; avgAttitude: number; avgPresentation: number; avgRules: number };
  overallScore: number;
}

const mockScorecards: TraderScorecard[] = [
  { id: '1', businessName: 'Rolling Dough Bakery', contactName: 'Sarah Johnson', attendance: { total: 20, onTime: 18, late: 1, noShow: 1, rate: 93 }, compliance: { total: 9, approved: 8, expired: 0, rate: 89 }, feedback: { count: 5, avgAttitude: 4.5, avgPresentation: 4.2, avgRules: 4.8 }, overallScore: 4.5 },
  { id: '2', businessName: 'Green Goddess Café', contactName: 'Tom Wilson', attendance: { total: 18, onTime: 16, late: 2, noShow: 0, rate: 94 }, compliance: { total: 9, approved: 9, expired: 0, rate: 100 }, feedback: { count: 4, avgAttitude: 4.8, avgPresentation: 4.5, avgRules: 4.7 }, overallScore: 4.7 },
  { id: '3', businessName: 'Smoke & Flame BBQ', contactName: 'Mike Chen', attendance: { total: 15, onTime: 12, late: 2, noShow: 1, rate: 80 }, compliance: { total: 9, approved: 6, expired: 2, rate: 67 }, feedback: { count: 3, avgAttitude: 3.5, avgPresentation: 3.8, avgRules: 3.2 }, overallScore: 3.4 },
  { id: '4', businessName: 'Fresh Harvest Farm', contactName: 'Emily Davis', attendance: { total: 22, onTime: 20, late: 1, noShow: 1, rate: 93 }, compliance: { total: 9, approved: 7, expired: 1, rate: 78 }, feedback: { count: 6, avgAttitude: 4.0, avgPresentation: 4.3, avgRules: 4.1 }, overallScore: 4.1 },
  { id: '5', businessName: 'Artisan Bread Co.', contactName: 'James Brown', attendance: { total: 10, onTime: 7, late: 1, noShow: 2, rate: 65 }, compliance: { total: 9, approved: 4, expired: 3, rate: 44 }, feedback: { count: 2, avgAttitude: 2.5, avgPresentation: 3.0, avgRules: 2.0 }, overallScore: 2.3 },
  { id: '6', businessName: 'The Honey Pot', contactName: 'Lisa Taylor', attendance: { total: 0, onTime: 0, late: 0, noShow: 0, rate: 0 }, compliance: { total: 0, approved: 0, expired: 0, rate: 0 }, feedback: { count: 0, avgAttitude: 0, avgPresentation: 0, avgRules: 0 }, overallScore: 0 },
];

function getScoreColor(score: number): string {
  if (score >= 4) return "text-emerald-600";
  if (score >= 3) return "text-amber-600";
  if (score >= 1) return "text-red-600";
  return "text-slate-400";
}

function getScoreBg(score: number): string {
  if (score >= 4) return "bg-emerald-50 border-emerald-200";
  if (score >= 3) return "bg-amber-50 border-amber-200";
  if (score >= 1) return "bg-red-50 border-red-200";
  return "bg-slate-50 border-slate-200";
}

function getScoreBadge(score: number) {
  if (score >= 4) return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Excellent</Badge>;
  if (score >= 3) return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Good</Badge>;
  if (score >= 2) return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">Needs Improvement</Badge>;
  if (score >= 1) return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Poor</Badge>;
  return <Badge className="bg-slate-100 text-slate-500 hover:bg-slate-100">No Data</Badge>;
}

function MiniStars({ rating }: { rating: number }) {
  if (rating === 0) return <span className="text-xs text-slate-400">N/A</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`h-3 w-3 ${star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
      ))}
      <span className="text-xs text-slate-500 ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

function SimpleSidebar() {
  const navItems = [
    { label: "Overview" },
    { label: "Traders" },
    { label: "Market Categories" },
    { label: "Market Schedule" },
    { label: "Stall Map" },
    { label: "Waitlist", badge: 3 },
    { label: "Messaging", badge: 2 },
    { label: "Approvals" },
    { label: "Scorecards", active: true },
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
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "score">("score");

  const filteredScorecards = useMemo(() => {
    let filtered = mockScorecards.filter(s =>
      s.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contactName.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (sortBy === "score") filtered.sort((a, b) => b.overallScore - a.overallScore);
    else filtered.sort((a, b) => a.businessName.localeCompare(b.businessName));
    return filtered;
  }, [searchQuery, sortBy]);

  const totalTraders = mockScorecards.length;
  const excellentCount = mockScorecards.filter(s => s.overallScore >= 4).length;
  const needsAttentionCount = mockScorecards.filter(s => s.overallScore > 0 && s.overallScore < 3).length;
  const noDataCount = mockScorecards.filter(s => s.overallScore === 0).length;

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
          <div className="max-w-7xl mx-auto space-y-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight font-['Playfair_Display']">Trader Scorecards</h1>
              <p className="text-slate-500 mt-1">Performance overview for all active traders</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-slate-900">{totalTraders}</p>
                  <p className="text-sm text-slate-500">Active Traders</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-lg shadow-slate-200/50 bg-emerald-50">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-emerald-600">{excellentCount}</p>
                  <p className="text-sm text-emerald-700">Excellent</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-red-600">{needsAttentionCount}</p>
                  <p className="text-sm text-red-700">Needs Attention</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-lg shadow-slate-200/50 bg-slate-50">
                <CardContent className="p-4 text-center">
                  <p className="text-3xl font-bold text-slate-500">{noDataCount}</p>
                  <p className="text-sm text-slate-500">No Data Yet</p>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input placeholder="Search traders..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
              </div>
              <Button variant="outline" className="gap-2" onClick={() => setSortBy(s => s === "score" ? "name" : "score")}>
                <ArrowUpDown className="h-4 w-4" />
                Sort by {sortBy === "score" ? "Name" : "Score"}
              </Button>
            </div>

            <div className="space-y-3">
              {filteredScorecards.map((sc) => (
                <Card key={sc.id} className={`border shadow-lg shadow-slate-200/50 transition-all duration-200 hover:shadow-xl cursor-pointer ${getScoreBg(sc.overallScore)}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-white font-semibold text-slate-700">
                          {sc.businessName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900 truncate">{sc.businessName}</p>
                          {getScoreBadge(sc.overallScore)}
                        </div>
                        <p className="text-sm text-slate-600">{sc.contactName}</p>
                      </div>
                      <div className="hidden md:flex items-center gap-6 text-sm">
                        <div className="text-center min-w-[80px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <UserCheck className="h-3.5 w-3.5 text-slate-500" /><span className="text-slate-500">Attendance</span>
                          </div>
                          {sc.attendance.total > 0 ? (
                            <div>
                              <span className={`font-semibold ${sc.attendance.rate >= 80 ? "text-emerald-600" : sc.attendance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>{sc.attendance.rate}%</span>
                              <Progress value={sc.attendance.rate} className="h-1.5 mt-1" />
                            </div>
                          ) : <span className="text-xs text-slate-400">N/A</span>}
                        </div>
                        <div className="text-center min-w-[80px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <Shield className="h-3.5 w-3.5 text-slate-500" /><span className="text-slate-500">Compliance</span>
                          </div>
                          {sc.compliance.total > 0 ? (
                            <div>
                              <span className={`font-semibold ${sc.compliance.rate >= 80 ? "text-emerald-600" : sc.compliance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>{sc.compliance.rate}%</span>
                              {sc.compliance.expired > 0 && <Badge className="bg-red-100 text-red-700 hover:bg-red-100 text-[10px] ml-1">{sc.compliance.expired} expired</Badge>}
                            </div>
                          ) : <span className="text-xs text-slate-400">N/A</span>}
                        </div>
                        <div className="text-center min-w-[90px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <Star className="h-3.5 w-3.5 text-slate-500" /><span className="text-slate-500">Feedback</span>
                          </div>
                          {sc.feedback.count > 0 ? (
                            <div>
                              <MiniStars rating={(sc.feedback.avgAttitude + sc.feedback.avgPresentation + sc.feedback.avgRules) / 3} />
                              <span className="text-[10px] text-slate-400 block">{sc.feedback.count} review{sc.feedback.count !== 1 ? 's' : ''}</span>
                            </div>
                          ) : <span className="text-xs text-slate-400">No reviews</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <p className={`text-2xl font-bold ${getScoreColor(sc.overallScore)}`}>{sc.overallScore > 0 ? sc.overallScore.toFixed(1) : "-"}</p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Score</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-slate-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
