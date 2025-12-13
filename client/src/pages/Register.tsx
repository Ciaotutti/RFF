import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API
    setTimeout(() => {
      toast({
        title: "Registration Submitted",
        description: "Thank you for your interest. We will review your application and get back to you.",
      });
      setLocation("/login");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-muted/20 py-12 px-4 sm:px-6 lg:px-8 flex justify-center">
      <Card className="w-full max-w-2xl animate-in slide-in-from-bottom-4 duration-500">
        <CardHeader>
          <Link href="/login">
            <Button variant="ghost" size="sm" className="w-fit mb-4 -ml-2 text-muted-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Login
            </Button>
          </Link>
          <CardTitle className="text-3xl font-serif">Trader Registration</CardTitle>
          <CardDescription>
            Register your interest to trade at Real Food Festivals. 
            Tell us about your products and requirements.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Business Details</h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input id="businessName" placeholder="e.g. The Artisan Baker" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name</Label>
                  <Input id="contactName" placeholder="Full Name" required />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website">Website / Instagram</Label>
                <Input id="website" placeholder="https://..." />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Product & Setup</h3>
              
              <div className="space-y-2">
                <Label htmlFor="description">Product Description</Label>
                <Textarea 
                  id="description" 
                  placeholder="Describe your food/products. What makes them special? Are they organic, locally sourced, etc?" 
                  className="min-h-[100px]"
                  required 
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="market">Preferred Market</Label>
                  <select 
                    id="market" 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option>Real Food Market, King's Cross</option>
                    <option>Canopy Market</option>
                    <option>Any / Flexible</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stallType">Stall Type Required</Label>
                  <select 
                    id="stallType" 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option>Gazebo (3m x 3m)</option>
                    <option>Table Top</option>
                    <option>Food Truck / Van</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Power Requirements</Label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="power-none" />
                    <Label htmlFor="power-none" className="font-normal">No power needed</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="power-16" />
                    <Label htmlFor="power-16" className="font-normal">16amp Supply</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="power-32" />
                    <Label htmlFor="power-32" className="font-normal">32amp Supply</Label>
                  </div>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-lg font-serif" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting Application...
                </>
              ) : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
