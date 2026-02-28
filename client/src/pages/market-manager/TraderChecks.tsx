import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { TraderCheckIn as TraderCheckInType, Trader, TraderCheck, TraderMarketInvitation } from "@shared/schema";

interface TraderListItem {
  traderId: string;
  name: string;
  business: string;
  stall: string;
  phone: string;
  category: string;
}

export default function TraderChecks() {
  const { marketId } = useParams<{ marketId: string }>();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: checkIns = [] } = useQuery<TraderCheckInType[]>({
    queryKey: [`/api/markets/${marketId}/check-ins`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
  });

  const { data: invitations = [], isLoading: loadingInvitations } = useQuery<TraderMarketInvitation[]>({
    queryKey: [`/api/invitations/market/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/market/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch invitations");
      return res.json();
    },
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) throw new Error("Failed to fetch traders");
      return res.json();
    },
  });

  const { data: traderChecks = [] } = useQuery<TraderCheck[]>({
    queryKey: [`/api/markets/${marketId}/trader-checks`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks`);
      if (!res.ok) throw new Error("Failed to fetch trader checks");
      return res.json();
    },
  });

  const submittedTraderIds = new Set(
    traderChecks.filter(c => c.status === "submitted").map(c => c.traderId)
  );
  const draftTraderIds = new Set(
    traderChecks.filter(c => c.status === "draft").map(c => c.traderId)
  );

  const seenTraderIds = new Set<string>();
  const traderList: TraderListItem[] = [];

  const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");
  for (const inv of acceptedInvitations) {
    if (seenTraderIds.has(inv.traderId)) continue;
    seenTraderIds.add(inv.traderId);
    const trader = traders.find(t => t.id === inv.traderId);
    const checkIn = checkIns.find(ci => ci.traderId === inv.traderId);
    traderList.push({
      traderId: inv.traderId,
      name: trader?.contactName || "Unknown",
      business: trader?.businessName || "Unknown Business",
      stall: checkIn?.stallNumber || inv.stallNumber || "—",
      phone: trader?.phone || "",
      category: trader?.category || "other",
    });
  }

  for (const ci of checkIns) {
    if (seenTraderIds.has(ci.traderId)) continue;
    seenTraderIds.add(ci.traderId);
    const trader = traders.find(t => t.id === ci.traderId);
    traderList.push({
      traderId: ci.traderId,
      name: trader?.contactName || "Unknown",
      business: trader?.businessName || "Unknown Business",
      stall: ci.stallNumber || "—",
      phone: trader?.phone || "",
      category: trader?.category || "other",
    });
  }

  const filtered = traderList.filter(
    (t) =>
      t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const submittedCount = filtered.filter(t => submittedTraderIds.has(t.traderId)).length;

  if (loadingInvitations) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Trader Checks</h1>
          <p className="text-muted-foreground mt-1">
            Complete compliance checklists for each trader
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search traders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-traders"
            />
          </div>
          <Badge variant="outline" className="whitespace-nowrap" data-testid="badge-progress">
            {submittedCount} / {filtered.length} completed
          </Badge>
        </div>

        <div className="space-y-2">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No traders linked to this market yet
              </CardContent>
            </Card>
          ) : (
            filtered.map((trader) => {
              const isSubmitted = submittedTraderIds.has(trader.traderId);
              const isDraft = draftTraderIds.has(trader.traderId);
              return (
                <Card
                  key={trader.traderId}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => navigate(`/market-manager/${marketId}/trader-checks/${trader.traderId}`)}
                  data-testid={`card-trader-${trader.traderId}`}
                >
                  <CardContent className="flex items-center gap-4 py-4">
                    <div className="flex-shrink-0">
                      {isSubmitted ? (
                        <CheckCircle2 className="h-8 w-8 text-emerald-500" data-testid={`icon-submitted-${trader.traderId}`} />
                      ) : (
                        <Circle className={`h-8 w-8 ${isDraft ? "text-amber-400" : "text-slate-300"}`} data-testid={`icon-pending-${trader.traderId}`} />
                      )}
                    </div>
                    <Avatar className="h-10 w-10 flex-shrink-0">
                      <AvatarFallback className="text-sm font-medium">
                        {trader.business.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" data-testid={`text-business-${trader.traderId}`}>
                        {trader.business}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {trader.name} · Stall {trader.stall}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {trader.category}
                      </Badge>
                      {isSubmitted && (
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                          Submitted
                        </Badge>
                      )}
                      {isDraft && !isSubmitted && (
                        <Badge className="bg-amber-100 text-amber-700 text-xs">
                          Draft
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </MarketManagerLayout>
  );
}
