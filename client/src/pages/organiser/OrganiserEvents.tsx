import React, { useState, useEffect } from "react";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, MapPin, Users, Plus, MoreHorizontal, Loader2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Market, MarketCategory } from "@shared/schema";

const ORGANISER_ID = "organiser-1";

export default function OrganiserEvents() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [marketCategories, setMarketCategories] = useState<MarketCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const { toast } = useToast();

  useEffect(() => {
    fetchMarkets();
    fetchMarketCategories();
  }, []);

  const fetchMarkets = async () => {
    try {
      const response = await fetch(`/api/markets/organiser/${ORGANISER_ID}`);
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

  const fetchMarketCategories = async () => {
    try {
      const response = await fetch('/api/market-categories');
      if (response.ok) {
        const data = await response.json();
        setMarketCategories(data);
      }
    } catch (error) {
      console.error("Error fetching market categories:", error);
    }
  };

  const handleCreateMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const selectedCategory = marketCategories.find(c => c.id === selectedCategoryId);
    if (!selectedCategory) {
      toast({
        title: "Error",
        description: "Please select a market.",
        variant: "destructive"
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organiserId: ORGANISER_ID,
          categoryId: selectedCategoryId,
          name: selectedCategory.name,
          location: selectedCategory.location || '',
          date: formData.get('nextDate'),
          startTime: formData.get('startTime') || '09:00',
          endTime: formData.get('endTime') || '17:00',
          capacity: formData.get('capacity') || '50',
          status: 'upcoming'
        })
      });

      if (response.ok) {
        const newMarket = await response.json();
        setMarkets([...markets, newMarket]);
        setIsCreateOpen(false);
        setSelectedCategoryId("");
        toast({
          title: "Event Created",
          description: `${newMarket.name} event has been successfully added.`,
        });
      } else {
        throw new Error('Failed to create event');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create event. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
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
                  <Label htmlFor="market">Market</Label>
                  <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
                    <SelectTrigger data-testid="select-market">
                      <SelectValue placeholder="Select a market..." />
                    </SelectTrigger>
                    <SelectContent>
                      {marketCategories.filter(c => !c.locked).length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          No markets available. Add markets first.
                        </div>
                      ) : (
                        marketCategories.filter(c => !c.locked).map((category) => (
                          <SelectItem key={category.id} value={category.id} data-testid={`select-market-option-${category.id}`}>
                            {category.name} {category.location && `- ${category.location}`}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nextDate">Date</Label>
                    <Input id="nextDate" name="nextDate" type="date" required data-testid="input-event-date" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="capacity">Capacity (Stalls)</Label>
                    <Input id="capacity" name="capacity" type="number" min="1" placeholder="50" required data-testid="input-event-capacity" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input id="startTime" name="startTime" type="time" defaultValue="09:00" required data-testid="input-event-start" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input id="endTime" name="endTime" type="time" defaultValue="17:00" required data-testid="input-event-end" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting || !selectedCategoryId} data-testid="button-create-event">
                    {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : 'Create Event'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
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
                      <span className="font-medium">Date: {market.date}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>{market.startTime} - {market.endTime}</span>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Users className="h-3 w-3" /> Capacity
                        </span>
                        <span className="font-medium">{market.capacity} stalls</span>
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
        )}
      </div>
    </OrganiserLayout>
  );
}
