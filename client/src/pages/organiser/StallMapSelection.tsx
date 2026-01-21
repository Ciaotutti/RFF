import OrganiserLayout from "@/components/OrganiserLayout";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MapPin, 
  LayoutGrid,
  ChevronRight,
  Building2
} from "lucide-react";
import type { MarketCategory } from "@shared/schema";

export default function StallMapSelection() {
  const { data: categories = [], isLoading } = useQuery<MarketCategory[]>({
    queryKey: ['/api/market-categories'],
    queryFn: async () => {
      const response = await fetch('/api/market-categories');
      if (!response.ok) {
        throw new Error('Failed to fetch categories');
      }
      return response.json();
    },
  });

  return (
    <OrganiserLayout>
      <div className="mb-6">
        <h1 className="text-3xl font-serif font-bold text-foreground">Stall Maps</h1>
        <p className="text-muted-foreground mt-1">Select a market venue to view and edit its stall layout</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Market Venues Found</h3>
            <p className="text-muted-foreground mt-1">Create market categories to set up stall maps</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => (
            <Link key={category.id} href={`/organiser/stall-map/${category.id}`}>
              <Card className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all h-full" data-testid={`card-market-${category.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <LayoutGrid className="h-6 w-6 text-primary" />
                    </div>
                    <Badge variant="secondary">
                      <MapPin className="h-3 w-3 mr-1" />
                      Venue
                    </Badge>
                  </div>
                  <CardTitle className="mt-4">{category.name}</CardTitle>
                  {category.description && (
                    <CardDescription>{category.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Click to view stall layout
                    </div>
                    <Button variant="ghost" size="sm" className="gap-1">
                      Open <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </OrganiserLayout>
  );
}
