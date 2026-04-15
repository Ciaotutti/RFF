import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  MapPin, 
  Calendar, 
  Users, 
  Clock, 
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Cloud,
  LogOut,
  Loader2,
  Filter
} from "lucide-react";
import type { Market, MarketCategory } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { isToday, parseISO, isFuture, isPast, isWithinInterval, startOfDay, endOfDay } from "date-fns";

function isMarketActiveToday(market: Market): boolean {
  const startDate = parseISO(market.date);
  if (isToday(startDate)) return true;
  if (market.endDate) {
    const endDate = parseISO(market.endDate);
    const today = new Date();
    return isWithinInterval(today, { start: startOfDay(startDate), end: endOfDay(endDate) });
  }
  return false;
}

function isMarketUpcoming(market: Market): boolean {
  const startDate = parseISO(market.date);
  return isFuture(startDate) && !isToday(startDate);
}

function isMarketPast(market: Market): boolean {
  const endDate = market.endDate ? parseISO(market.endDate) : parseISO(market.date);
  return isPast(endOfDay(endDate)) && !isToday(endDate);
}

const getStatusBadge = (status: string, market: Market) => {
  if (isMarketActiveToday(market)) {
    return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Open Now</Badge>;
  }
  if (status === "completed" || isMarketPast(market)) {
    return <Badge variant="outline" className="text-muted-foreground">Completed</Badge>;
  }
  return <Badge variant="secondary">Upcoming</Badge>;
};

export default function MarketSelect() {
  const { toast } = useToast();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [categories, setCategories] = useState<MarketCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [previousMarketsOpen, setPreviousMarketsOpen] = useState(false);
  const [previousMarketsVisible, setPreviousMarketsVisible] = useState(7);

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    setPreviousMarketsVisible(7);
  };

  useEffect(() => {
    fetchAllMarkets();
    fetchCategories();
  }, []);

  const fetchAllMarkets = async () => {
    try {
      const response = await fetch('/api/markets', { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setMarkets(data);
      }
    } catch (error) {
      console.error("Error fetching markets:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load markets. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/market-categories', { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load categories. Please try again." });
    }
  };

  const filterByCategory = (marketList: Market[]) => {
    if (selectedCategory === "all") return marketList;
    return marketList.filter(market => market.categoryId === selectedCategory);
  };

  const activeMarkets = markets.filter(market => market.status !== 'cancelled');

  const allPreviousMarkets = activeMarkets.filter(market => 
    isMarketPast(market) && !isMarketActiveToday(market)
  ).sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());

  const allTodaysMarkets = activeMarkets.filter(market => isMarketActiveToday(market));
  const allUpcomingMarkets = activeMarkets.filter(market => isMarketUpcoming(market));

  const previousMarkets = filterByCategory(allPreviousMarkets);
  const todaysMarkets = filterByCategory(allTodaysMarkets);
  const upcomingMarkets = filterByCategory(allUpcomingMarkets);

  const visiblePreviousMarkets = previousMarkets.slice(0, previousMarketsVisible);
  const hasMorePreviousMarkets = previousMarkets.length > previousMarketsVisible;

  const handleShowMore = () => {
    setPreviousMarketsVisible(prev => prev + 7);
  };

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId) return null;
    const category = categories.find(c => c.id === categoryId);
    return category?.name;
  };

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <img 
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                alt="Real Food Festival" 
                className="h-7 w-7 brightness-0 invert" 
              />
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
            <div className="flex items-center gap-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                <SelectTrigger className="w-[200px]" data-testid="select-category-filter">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="option-category-all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id} data-testid={`option-category-${category.id}`}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="text-xs">
                  Filtered: {getCategoryName(selectedCategory)}
                </Badge>
              )}
            </div>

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
                                {getStatusBadge(market.status, market)}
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

            <section>
              <Collapsible open={previousMarketsOpen} onOpenChange={setPreviousMarketsOpen}>
                <CollapsibleTrigger asChild>
                  <button 
                    className="w-full flex items-center justify-between p-4 bg-muted/30 rounded-lg border hover:bg-muted/50 transition-colors"
                    data-testid="button-toggle-previous-markets"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-muted-foreground" />
                      <h2 className="text-xl font-serif font-bold text-foreground">Previous Markets</h2>
                      <Badge variant="outline" className="ml-2">{previousMarkets.length}</Badge>
                    </div>
                    {previousMarketsOpen ? (
                      <ChevronUp className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    )}
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-4">
                  {previousMarkets.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid gap-4">
                        {visiblePreviousMarkets.map((market) => (
                          <Link key={market.id} href={`/market-manager/${market.id}`}>
                            <Card 
                              className="cursor-pointer transition-all duration-200 hover:shadow-md opacity-70 hover:opacity-90"
                              data-testid={`card-previous-market-${market.id}`}
                            >
                              <CardContent className="p-5">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                      <h3 className="font-semibold text-foreground">{market.name}</h3>
                                      <Badge variant="outline" className="text-muted-foreground">{market.date}</Badge>
                                      {getCategoryName(market.categoryId) && (
                                        <Badge variant="secondary" className="text-xs">{getCategoryName(market.categoryId)}</Badge>
                                      )}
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
                      {hasMorePreviousMarkets && (
                        <div className="flex justify-center">
                          <Button 
                            variant="outline" 
                            onClick={handleShowMore}
                            data-testid="button-show-more-previous"
                          >
                            Show More ({previousMarkets.length - previousMarketsVisible} remaining)
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
                      <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No previous markets found</p>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
