import { useState, useMemo } from "react";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Search,
  Star,
  TrendingUp,
  Shield,
  UserCheck,
  Loader2,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import type { Trader, ScorecardFeedback, TraderCheckIn, ComplianceDocument } from "@shared/schema";

interface TraderScorecard {
  trader: Trader;
  attendance: { total: number; onTime: number; late: number; noShow: number; rate: number };
  compliance: { total: number; approved: number; expired: number; rate: number };
  feedback: { count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number };
  overallScore: number;
}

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
        <Star
          key={star}
          className={`h-3 w-3 ${
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-slate-200"
          }`}
        />
      ))}
      <span className="text-xs text-slate-500 ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

function isDocumentExpired(expiryDate: string): boolean {
  const expiry = new Date(expiryDate);
  return expiry < new Date();
}

export default function TraderScorecards() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "score">("score");

  const { data: traders = [], isLoading: tradersLoading } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      return res.json();
    },
  });

  const { data: allFeedback = [] } = useQuery<ScorecardFeedback[]>({
    queryKey: ["/api/scorecard-feedback"],
    queryFn: async () => {
      const res = await fetch("/api/scorecard-feedback");
      return res.json();
    },
  });

  const { data: allCheckIns = [] } = useQuery<TraderCheckIn[]>({
    queryKey: ["/api/check-ins/all"],
    queryFn: async () => {
      const res = await fetch("/api/check-ins/all");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: allDocs = [] } = useQuery<ComplianceDocument[]>({
    queryKey: ["/api/compliance-documents"],
    queryFn: async () => {
      const res = await fetch("/api/compliance-documents");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const scorecards: TraderScorecard[] = useMemo(() => {
    return traders
      .filter(t => t.status === "active")
      .map(trader => {
        const traderFeedback = allFeedback.filter(f => f.traderId === trader.id);
        const traderCheckIns = allCheckIns.filter(c => c.traderId === trader.id);
        const traderDocs = allDocs.filter(d => d.traderId === trader.id);

        const totalCheckIns = traderCheckIns.length;
        const onTime = traderCheckIns.filter(c => c.status === "checked-in").length;
        const late = traderCheckIns.filter(c => c.status === "late").length;
        const noShow = traderCheckIns.filter(c => c.status === "no-show").length;
        const attendanceRate = totalCheckIns > 0 ? ((onTime + late * 0.5) / totalCheckIns) * 100 : 0;

        const totalDocs = traderDocs.length;
        const approvedDocs = traderDocs.filter(d => d.status === "approved").length;
        const expiredDocs = traderDocs.filter(d => d.expiryDate && isDocumentExpired(d.expiryDate)).length;
        const complianceRate = totalDocs > 0 ? (approvedDocs / totalDocs) * 100 : 0;

        const feedbackWithAttitude = traderFeedback.filter(f => f.attitudeRating);
        const feedbackWithPresentation = traderFeedback.filter(f => f.presentationRating);
        const feedbackWithRules = traderFeedback.filter(f => f.rulesRating);
        const feedbackWithOverallQuality = traderFeedback.filter(f => f.overallQualityRating);
        const feedbackWithProduce = traderFeedback.filter(f => f.produceRating);
        const avgAttitude = feedbackWithAttitude.length > 0 ? feedbackWithAttitude.reduce((s, f) => s + (f.attitudeRating || 0), 0) / feedbackWithAttitude.length : 0;
        const avgPresentation = feedbackWithPresentation.length > 0 ? feedbackWithPresentation.reduce((s, f) => s + (f.presentationRating || 0), 0) / feedbackWithPresentation.length : 0;
        const avgRules = feedbackWithRules.length > 0 ? feedbackWithRules.reduce((s, f) => s + (f.rulesRating || 0), 0) / feedbackWithRules.length : 0;
        const avgOverallQuality = feedbackWithOverallQuality.length > 0 ? feedbackWithOverallQuality.reduce((s, f) => s + (f.overallQualityRating || 0), 0) / feedbackWithOverallQuality.length : 0;
        const avgProduce = feedbackWithProduce.length > 0 ? feedbackWithProduce.reduce((s, f) => s + (f.produceRating || 0), 0) / feedbackWithProduce.length : 0;

        const scores: number[] = [];
        if (totalCheckIns > 0) scores.push(attendanceRate / 20);
        if (totalDocs > 0) scores.push(complianceRate / 20);
        if (feedbackWithAttitude.length > 0) scores.push(avgAttitude);
        if (feedbackWithPresentation.length > 0) scores.push(avgPresentation);
        if (feedbackWithRules.length > 0) scores.push(avgRules);
        if (feedbackWithOverallQuality.length > 0) scores.push(avgOverallQuality);
        if (feedbackWithProduce.length > 0) scores.push(avgProduce);
        const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

        return {
          trader,
          attendance: { total: totalCheckIns, onTime, late, noShow, rate: Math.round(attendanceRate) },
          compliance: { total: totalDocs, approved: approvedDocs, expired: expiredDocs, rate: Math.round(complianceRate) },
          feedback: {
            count: traderFeedback.length,
            avgAttitude: Math.round(avgAttitude * 10) / 10,
            avgPresentation: Math.round(avgPresentation * 10) / 10,
            avgRules: Math.round(avgRules * 10) / 10,
            avgOverallQuality: Math.round(avgOverallQuality * 10) / 10,
            avgProduce: Math.round(avgProduce * 10) / 10,
          },
          overallScore: Math.round(overallScore * 10) / 10,
        };
      });
  }, [traders, allFeedback, allCheckIns, allDocs]);

  const filteredScorecards = useMemo(() => {
    let filtered = scorecards.filter(s =>
      s.trader.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.trader.contactName.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (sortBy === "score") {
      filtered.sort((a, b) => b.overallScore - a.overallScore);
    } else {
      filtered.sort((a, b) => a.trader.businessName.localeCompare(b.trader.businessName));
    }
    return filtered;
  }, [scorecards, searchQuery, sortBy]);

  const totalTraders = scorecards.length;
  const excellentCount = scorecards.filter(s => s.overallScore >= 4).length;
  const needsAttentionCount = scorecards.filter(s => s.overallScore > 0 && s.overallScore < 3).length;
  const noDataCount = scorecards.filter(s => s.overallScore === 0).length;

  if (tradersLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
            Trader Scorecards
          </h1>
          <p className="text-slate-500 mt-1">Performance overview for all active traders</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-900" data-testid="text-total-traders">{totalTraders}</p>
              <p className="text-sm text-slate-500">Active Traders</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-emerald-50">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-emerald-600" data-testid="text-excellent-count">{excellentCount}</p>
              <p className="text-sm text-emerald-700">Excellent</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-red-600" data-testid="text-attention-count">{needsAttentionCount}</p>
              <p className="text-sm text-red-700">Needs Attention</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-slate-50">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-500" data-testid="text-nodata-count">{noDataCount}</p>
              <p className="text-sm text-slate-500">No Data Yet</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search traders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-scorecards"
            />
          </div>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setSortBy(s => s === "score" ? "name" : "score")}
            data-testid="button-sort"
          >
            <ArrowUpDown className="h-4 w-4" />
            Sort by {sortBy === "score" ? "Name" : "Score"}
          </Button>
        </div>

        <div className="space-y-3">
          {filteredScorecards.length === 0 ? (
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
              <CardContent className="p-12 text-center">
                <Star className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No traders found</p>
              </CardContent>
            </Card>
          ) : (
            filteredScorecards.map((sc) => (
              <Link key={sc.trader.id} href={`/organiser/scorecards/${sc.trader.id}`}>
                <Card
                  className={`border shadow-lg shadow-slate-200/50 transition-all duration-200 hover:shadow-xl cursor-pointer ${getScoreBg(sc.overallScore)}`}
                  data-testid={`card-scorecard-${sc.trader.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-white font-semibold text-slate-700">
                          {sc.trader.businessName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900 truncate">{sc.trader.businessName}</p>
                          {getScoreBadge(sc.overallScore)}
                        </div>
                        <p className="text-sm text-slate-600">{sc.trader.contactName}</p>
                      </div>

                      <div className="hidden md:flex items-center gap-6 text-sm">
                        <div className="text-center min-w-[80px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                            <span className="text-slate-500">Attendance</span>
                          </div>
                          {sc.attendance.total > 0 ? (
                            <div>
                              <span className={`font-semibold ${sc.attendance.rate >= 80 ? "text-emerald-600" : sc.attendance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>
                                {sc.attendance.rate}%
                              </span>
                              <Progress
                                value={sc.attendance.rate}
                                className="h-1.5 mt-1"
                              />
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">N/A</span>
                          )}
                        </div>

                        <div className="text-center min-w-[80px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <Shield className="h-3.5 w-3.5 text-slate-500" />
                            <span className="text-slate-500">Compliance</span>
                          </div>
                          {sc.compliance.total > 0 ? (
                            <div>
                              <span className={`font-semibold ${sc.compliance.rate >= 80 ? "text-emerald-600" : sc.compliance.rate >= 60 ? "text-amber-600" : "text-red-600"}`}>
                                {sc.compliance.rate}%
                              </span>
                              {sc.compliance.expired > 0 && (
                                <Badge className="bg-red-100 text-red-700 hover:bg-red-100 text-[10px] ml-1">{sc.compliance.expired} expired</Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">N/A</span>
                          )}
                        </div>

                        <div className="text-center min-w-[90px]">
                          <div className="flex items-center gap-1 justify-center mb-1">
                            <Star className="h-3.5 w-3.5 text-slate-500" />
                            <span className="text-slate-500">Feedback</span>
                          </div>
                          {sc.feedback.count > 0 ? (
                            <div>
                              <MiniStars rating={(() => { const vals = [sc.feedback.avgAttitude, sc.feedback.avgPresentation, sc.feedback.avgRules, sc.feedback.avgOverallQuality, sc.feedback.avgProduce].filter(v => v > 0); return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0; })()} />
                              <span className="text-[10px] text-slate-400 block">{sc.feedback.count} review{sc.feedback.count !== 1 ? 's' : ''}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No reviews</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-center">
                          <p className={`text-2xl font-bold ${getScoreColor(sc.overallScore)}`} data-testid={`text-score-${sc.trader.id}`}>
                            {sc.overallScore > 0 ? sc.overallScore.toFixed(1) : "-"}
                          </p>
                          <p className="text-[10px] text-slate-500 uppercase tracking-wider">Score</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-slate-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </div>
    </OrganiserLayout>
  );
}
