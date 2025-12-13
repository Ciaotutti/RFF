import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mockEvents, MarketEvent } from "@/lib/mockData";
import { 
  CalendarDays, 
  MapPin, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  Calendar,
  CheckCircle2
} from "lucide-react";
import { Link } from "wouter";
import { format, parseISO, isToday, isFuture, isPast } from "date-fns";

export default function Schedule() {
  // Sort events by date
  const sortedEvents = [...mockEvents].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const upcomingEvents = sortedEvents.filter(event => 
    isFuture(parseISO(event.date)) || isToday(parseISO(event.date))
  );

  const pastEvents = sortedEvents.filter(event => 
    isPast(parseISO(event.date)) && !isToday(parseISO(event.date))
  ).reverse(); // Most recent past event first

  const EventCard = ({ event }: { event: MarketEvent }) => {
    const isLive = isToday(parseISO(event.date));

    return (
      <Card className={`overflow-hidden transition-all hover:shadow-md ${isLive ? 'border-emerald-500 border-2' : ''}`}>
        <div className="flex flex-col md:flex-row">
          {/* Date Column */}
          <div className={`
            p-6 flex flex-col items-center justify-center min-w-[120px]
            ${isLive ? 'bg-emerald-50 text-emerald-700' : 'bg-muted/30 text-muted-foreground'}
          `}>
            <span className="text-3xl font-bold">{format(parseISO(event.date), 'dd')}</span>
            <span className="text-sm font-medium uppercase tracking-wider">{format(parseISO(event.date), 'MMM')}</span>
            <span className="text-xs opacity-75 mt-1">{format(parseISO(event.date), 'yyyy')}</span>
            
            {isLive && (
              <Badge className="mt-3 bg-emerald-600 hover:bg-emerald-700 animate-pulse shadow-sm">
                LIVE NOW
              </Badge>
            )}
          </div>

          {/* Details Column */}
          <div className="flex-1 p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 mb-2">
                <h3 className="text-xl font-bold text-foreground">{event.name}</h3>
                {event.status === 'completed' && (
                  <Badge variant="secondary" className="w-fit flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Completed
                  </Badge>
                )}
              </div>
              
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  {event.location}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  {event.startTime} - {event.endTime}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
               {isLive ? (
                 <Link href={`/market/${event.marketId}`}>
                   <Button className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700">
                     Check-in Staff <ArrowRight className="ml-2 h-4 w-4" />
                   </Button>
                 </Link>
               ) : event.status === 'scheduled' ? (
                 <Link href={`/market/${event.marketId}`}>
                    <Button variant="outline" className="w-full md:w-auto">
                      View Details
                    </Button>
                 </Link>
               ) : (
                 <Button variant="ghost" className="w-full md:w-auto text-muted-foreground" disabled>
                   View Summary
                 </Button>
               )}
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Full Schedule</h1>
            <p className="text-muted-foreground mt-1">View your upcoming markets and past trading history.</p>
          </div>
        </div>

        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger value="upcoming">Upcoming & Live</TabsTrigger>
            <TabsTrigger value="past">Past Events</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4 animate-in fade-in-50">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))
            ) : (
              <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed">
                <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-lg font-medium">No upcoming events</h3>
                <p className="text-muted-foreground">You don't have any markets scheduled at the moment.</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4 animate-in fade-in-50">
             {pastEvents.length > 0 ? (
              pastEvents.map(event => (
                <EventCard key={event.id} event={event} />
              ))
            ) : (
              <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed">
                <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-lg font-medium">No past events</h3>
                <p className="text-muted-foreground">Your trading history will appear here.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
