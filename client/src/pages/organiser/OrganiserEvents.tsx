import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockMarkets } from "@/lib/mockData";
import { Calendar as CalendarIcon, MapPin, Users, Plus, MoreHorizontal } from "lucide-react";
import { Link } from "wouter";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function OrganiserEvents() {
  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Events & Schedule</h1>
            <p className="text-muted-foreground mt-1">Manage market dates and trader allocations.</p>
          </div>
          <Button className="shadow-sm">
            <Plus className="mr-2 h-4 w-4" /> Create Event
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mockMarkets.map((market) => (
            <Card key={market.id} className="group hover:shadow-md transition-all border-l-4 border-l-primary/50">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'} className="mb-2">
                    {market.status}
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 -mt-2">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>Edit Event</DropdownMenuItem>
                      <DropdownMenuItem>Manage Bookings</DropdownMenuItem>
                      <DropdownMenuItem>Download Floorplan</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive">Cancel Event</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <CardTitle className="text-xl group-hover:text-primary transition-colors">{market.name}</CardTitle>
                <CardDescription className="flex items-center gap-1 mt-1">
                  <MapPin className="h-3 w-3" /> {market.location}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Next: {market.nextDate}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Users className="h-3 w-3" /> Capacity
                      </span>
                      <span className="font-medium">{market.booked} / {market.capacity}</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary" 
                        style={{ width: `${(market.booked / market.capacity) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <Button variant="outline" size="sm" className="w-full">Floorplan</Button>
                    <Link href={`/organiser/market/${market.id}`} className="w-full">
                      <Button size="sm" className="w-full">Manage</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {/* Add New Placeholder Card */}
          <button className="border-2 border-dashed border-muted-foreground/20 rounded-xl p-8 flex flex-col items-center justify-center text-muted-foreground hover:border-primary/50 hover:bg-muted/10 transition-all gap-3 h-full min-h-[250px]">
             <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
               <Plus className="h-6 w-6" />
             </div>
             <span className="font-medium">Add New Market Location</span>
          </button>
        </div>
      </div>
    </OrganiserLayout>
  );
}
