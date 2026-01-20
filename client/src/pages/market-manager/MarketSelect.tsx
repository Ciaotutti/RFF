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
  CloudRain,
  Cloud,
  LogOut
} from "lucide-react";

interface Market {
  id: string;
  name: string;
  location: string;
  date: string;
  time: string;
  tradersBooked: number;
  tradersCheckedIn: number;
  status: "upcoming" | "open" | "closed";
  weather: "sunny" | "cloudy" | "rainy";
}

const todaysMarkets: Market[] = [
  {
    id: "1",
    name: "Camden Sunday Market",
    location: "Camden Lock, London",
    date: "Today",
    time: "08:00 - 18:00",
    tradersBooked: 32,
    tradersCheckedIn: 24,
    status: "open",
    weather: "sunny",
  },
  {
    id: "2",
    name: "Borough Farmers Market",
    location: "Borough High St, London",
    date: "Today",
    time: "10:00 - 17:00",
    tradersBooked: 45,
    tradersCheckedIn: 0,
    status: "upcoming",
    weather: "cloudy",
  },
  {
    id: "3",
    name: "Greenwich Market",
    location: "Greenwich, London",
    date: "Today",
    time: "10:00 - 17:30",
    tradersBooked: 28,
    tradersCheckedIn: 28,
    status: "closed",
    weather: "sunny",
  },
];

const upcomingMarkets: Market[] = [
  {
    id: "4",
    name: "Kings Cross Market",
    location: "Kings Cross, London",
    date: "Tomorrow",
    time: "09:00 - 18:00",
    tradersBooked: 38,
    tradersCheckedIn: 0,
    status: "upcoming",
    weather: "rainy",
  },
  {
    id: "5",
    name: "Elephant and Castle Market",
    location: "Elephant and Castle, London",
    date: "Saturday",
    time: "08:00 - 19:00",
    tradersBooked: 52,
    tradersCheckedIn: 0,
    status: "upcoming",
    weather: "cloudy",
  },
];

const getStatusBadge = (status: Market["status"]) => {
  switch (status) {
    case "open":
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Open Now</Badge>;
    case "upcoming":
      return <Badge variant="secondary">Upcoming</Badge>;
    case "closed":
      return <Badge variant="outline" className="text-muted-foreground">Closed</Badge>;
  }
};

const getWeatherIcon = (weather: Market["weather"]) => {
  switch (weather) {
    case "sunny":
      return <Sun className="h-4 w-4 text-amber-500" />;
    case "cloudy":
      return <Cloud className="h-4 w-4 text-slate-400" />;
    case "rainy":
      return <CloudRain className="h-4 w-4 text-blue-500" />;
  }
};

export default function MarketSelect() {
  return (
    <div className="min-h-screen bg-muted/20">
      {/* Header */}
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
        {/* Today's Markets */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-serif font-bold text-foreground">Today's Markets</h2>
            <Badge variant="secondary" className="ml-2">{todaysMarkets.length}</Badge>
          </div>
          
          <div className="grid gap-4">
            {todaysMarkets.map((market) => (
              <Link key={market.id} href={`/market-manager/${market.id}`}>
                <Card 
                  className={`cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 ${
                    market.status === "open" ? "ring-2 ring-primary ring-offset-2" : ""
                  }`}
                  data-testid={`card-market-${market.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-foreground">{market.name}</h3>
                          {getStatusBadge(market.status)}
                          {getWeatherIcon(market.weather)}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {market.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {market.time}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {market.status === "open" 
                              ? `${market.tradersCheckedIn}/${market.tradersBooked} checked in`
                              : `${market.tradersBooked} traders booked`
                            }
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                    
                    {market.status === "open" && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="flex items-center justify-between">
                          <div className="flex gap-6">
                            <div>
                              <p className="text-2xl font-bold text-primary">{market.tradersCheckedIn}</p>
                              <p className="text-xs text-muted-foreground">Checked In</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-amber-600">{market.tradersBooked - market.tradersCheckedIn}</p>
                              <p className="text-xs text-muted-foreground">Pending</p>
                            </div>
                          </div>
                          <Button className="bg-primary" data-testid={`button-manage-${market.id}`}>
                            Manage Market
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Upcoming Markets */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-xl font-serif font-bold text-foreground">Upcoming Markets</h2>
            <Badge variant="outline" className="ml-2">{upcomingMarkets.length}</Badge>
          </div>
          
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
                          {getWeatherIcon(market.weather)}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {market.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {market.time}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {market.tradersBooked} traders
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
        </section>
      </main>
    </div>
  );
}
