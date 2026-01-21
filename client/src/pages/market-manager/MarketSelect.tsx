import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  MapPin, 
  Calendar, 
  Users, 
  Clock, 
  ChevronRight,
  Sun,
  Cloud,
  LogOut,
  Loader2
} from "lucide-react";
import type { Market } from "@shared/schema";
import { isToday, parseISO, isFuture } from "date-fns";

const getStatusBadge = (status: string, date: string) => {
  const marketDate = parseISO(date);
  if (isToday(marketDate)) {
    return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Open Now</Badge>;
  }
  if (status === "completed") {
    return <Badge variant="outline" className="text-muted-foreground">Completed</Badge>;
  }
  return <Badge variant="secondary">Upcoming</Badge>;
};

export default function MarketSelect() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAllMarkets();
  }, []);

  const fetchAllMarkets = async () => {
    try {
      const response = await fetch('/api/markets');
      if (response.ok) {
        const data = await response.json();
        setMarkets(data);
      }
    } catch (error) {
      console.error("Error fetching markets:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const todaysMarkets = markets.filter(market => isToday(parseISO(market.date)));
  const upcomingMarkets = markets.filter(market => 
    isFuture(parseISO(market.date)) && !isToday(parseISO(market.date))
  );

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500 flex items-center justify-center">
              <Sun className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold">Market Manager</h1>
              <p className="text-sm text-sidebar-foreground/70">Select a market to manage</p>
            </div>
          </div>
          <Link href="/login">
            <Button variant="ghost" className="text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-accent" data-testid="button-logout">
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-serif font-bold text-foreground">Today's Markets</h2>
                <Badge variant="secondary" className="ml-2">{todaysMarkets.length}</Badge>
              </div>
              
              {todaysMarkets.length > 0 ? (
                <div className="grid gap-4">
                  {todaysMarkets.map((market) => (
                    <Link key={market.id} href={`/market-manager/${market.id}`}>
                      <Card 
                        className="cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 ring-2 ring-primary ring-offset-2"
                        data-testid={`card-market-${market.id}`}
                      >
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-lg font-semibold text-foreground">{market.name}</h3>
                                {getStatusBadge(market.status, market.date)}
                                <Cloud className="h-4 w-4 text-slate-400" />
                              </div>
                              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-4 w-4" />
                                  {market.location}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-4 w-4" />
                                  {market.startTime} - {market.endTime}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="h-4 w-4" />
                                  {market.capacity} stalls
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          </div>
                          
                          <div className="mt-4 pt-4 border-t">
                            <div className="flex items-center justify-between">
                              <div className="flex gap-6">
                                <div>
                                  <p className="text-2xl font-bold text-primary">0</p>
                                  <p className="text-xs text-muted-foreground">Checked In</p>
                                </div>
                                <div>
                                  <p className="text-2xl font-bold text-amber-600">{market.capacity}</p>
                                  <p className="text-xs text-muted-foreground">Capacity</p>
                                </div>
                              </div>
                              <Button className="bg-primary" data-testid={`button-manage-${market.id}`}>
                                Manage Market
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
                  <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">No markets scheduled for today</p>
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-xl font-serif font-bold text-foreground">Upcoming Markets</h2>
                <Badge variant="outline" className="ml-2">{upcomingMarkets.length}</Badge>
              </div>
              
              {upcomingMarkets.length > 0 ? (
                <div className="grid gap-4">
                  {upcomingMarkets.map((market) => (
                    <Link key={market.id} href={`/market-manager/${market.id}`}>
                      <Card 
                        className="cursor-pointer transition-all duration-200 hover:shadow-md opacity-80 hover:opacity-100"
                        data-testid={`card-market-${market.id}`}
                      >
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-1">
                                <h3 className="font-semibold text-foreground">{market.name}</h3>
                                <Badge variant="outline">{market.date}</Badge>
                                <Cloud className="h-4 w-4 text-slate-400" />
                              </div>
                              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {market.location}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {market.startTime} - {market.endTime}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {market.capacity} stalls
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
                  <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">No upcoming markets scheduled</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
