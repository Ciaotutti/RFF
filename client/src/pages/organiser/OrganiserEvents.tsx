import React, { useState } from "react";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockMarkets, Market } from "@/lib/mockData";
import { Calendar as CalendarIcon, MapPin, Users, Plus, MoreHorizontal } from "lucide-react";
import { Link } from "wouter";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function OrganiserEvents() {
  const [markets, setMarkets] = useState<Market[]>(mockMarkets);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();

  const handleCreateMarket = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const newMarket: Market = {
      id: `market-${Date.now()}`,
      name: formData.get('name') as string,
      location: formData.get('location') as string,
      capacity: parseInt(formData.get('capacity') as string) || 0,
      nextDate: formData.get('nextDate') as string,
      dates: [], // Simplified for demo
      booked: 0,
      status: 'upcoming'
    };

    setMarkets([...markets, newMarket]);
    setIsCreateOpen(false);
    toast({
      title: "Market Created",
      description: `${newMarket.name} has been successfully added.`,
    });
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Events & Schedule</h1>
            <p className="text-muted-foreground mt-1">Manage market dates and trader allocations.</p>
          </div>
          
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-sm">
                <Plus className="mr-2 h-4 w-4" /> Create Event
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
                <DialogDescription>
                  Add a new market location and schedule.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMarket} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Event Name</Label>
                  <Input id="name" name="name" placeholder="e.g. Summer Food Festival" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" name="location" placeholder="e.g. City Square" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nextDate">Next Date</Label>
                    <Input id="nextDate" name="nextDate" type="date" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="capacity">Capacity (Stalls)</Label>
                    <Input id="capacity" name="capacity" type="number" min="1" placeholder="50" required />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button type="submit">Create Event</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {markets.map((market) => (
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
          <Button 
            variant="ghost" 
            className="h-full min-h-[250px] p-0 border-2 border-dashed border-muted-foreground/20 rounded-xl hover:border-primary/50 hover:bg-muted/10 transition-all"
            onClick={() => setIsCreateOpen(true)}
          >
             <div className="flex flex-col items-center justify-center gap-3 w-full h-full">
               <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                 <Plus className="h-6 w-6" />
               </div>
               <span className="font-medium text-muted-foreground">Add New Market Location</span>
             </div>
          </Button>
        </div>
      </div>
    </OrganiserLayout>
  );
}
