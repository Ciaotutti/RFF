import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
      <Card className="w-full max-w-3xl animate-in slide-in-from-bottom-4 duration-500">
        <CardHeader>
          <Link href="/login">
            <Button variant="ghost" size="sm" className="w-fit mb-4 -ml-2 text-muted-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Login
            </Button>
          </Link>
          <CardTitle className="text-3xl font-serif">Trader Registration</CardTitle>
          <CardDescription>
            Register your interest to trade at Real Food Festivals. 
            We look for the best traders in the business who care about quality, integrity, and sustainability.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Markets & Dates */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Market Selection</h3>
              
              <div className="space-y-3">
                <Label>Please select which market/s you are interested in applying to: *</Label>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="market-kx" />
                    <Label htmlFor="market-kx" className="font-normal">Real Food Market, King's Cross</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="market-euston" />
                    <Label htmlFor="market-euston" className="font-normal">Real Food Market, Euston Station</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="market-canopy" />
                    <Label htmlFor="market-canopy" className="font-normal">Canopy Market, N1C</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="market-elephant" />
                    <Label htmlFor="market-elephant" className="font-normal">Elephant Park Market</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="market-chelsea" />
                    <Label htmlFor="market-chelsea" className="font-normal">Duke of York Square Food Market</Label>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Dates: *</Label>
                <RadioGroup defaultValue="regular">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="regular" id="regular" />
                    <Label htmlFor="regular" className="font-normal">Regular weekly trading</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="one-off" id="one-off" />
                    <Label htmlFor="one-off" className="font-normal">One-off dates only</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            {/* Business Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Company Information</h3>
              
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name *</Label>
                <Input id="companyName" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="offer">Proposed Offer You Will Be Selling *</Label>
                <Textarea 
                  id="offer" 
                  placeholder="Please outline your proposed product range, or menu" 
                  className="min-h-[100px]"
                  required 
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website *</Label>
                  <Input id="website" placeholder="https://..." required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social">Social Media Handles *</Label>
                  <Input id="social" placeholder="@yourhandle" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="unique">What is different, unique or special about your business? *</Label>
                <Textarea id="unique" required className="min-h-[80px]" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="experience">Experience</Label>
                <Textarea 
                  id="experience" 
                  placeholder="Please list any other festivals or markets you have recently traded at" 
                />
              </div>
            </div>

            {/* Quality & Welfare */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Quality & Welfare Standards</h3>
              <div className="space-y-3">
                <Label>Please select any of the below which apply to your ingredients:</Label>
                <div className="grid sm:grid-cols-2 gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="q-organic" />
                    <Label htmlFor="q-organic" className="font-normal">Organic or Biodynamic</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="q-freerange" />
                    <Label htmlFor="q-freerange" className="font-normal">Free-range</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="q-rspca" />
                    <Label htmlFor="q-rspca" className="font-normal">RSPCA Freedom Food Certified</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="q-fish" />
                    <Label htmlFor="q-fish" className="font-normal">Sustainable/MSC Fish</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="q-fairtrade" />
                    <Label htmlFor="q-fairtrade" className="font-normal">Fair Trade Certified</Label>
                  </div>
                </div>
              </div>
            </div>

            {/* Logistics */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Logistics</h3>
              
              <div className="space-y-3">
                <Label>Power Requirements (NB. power is limited and NOT available at Duke of York Square)</Label>
                <RadioGroup defaultValue="none">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="0-500w" id="p-500" />
                    <Label htmlFor="p-500" className="font-normal">0-500W</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="500w-1kw" id="p-1k" />
                    <Label htmlFor="p-1k" className="font-normal">500W - 1KW</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="2kw" id="p-2k" />
                    <Label htmlFor="p-2k" className="font-normal">2KW</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="3kw" id="p-3k" />
                    <Label htmlFor="p-3k" className="font-normal">3KW</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Gas Usage (Gas Safe Certificate required)</Label>
                <RadioGroup defaultValue="no">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="yes" id="gas-yes" />
                    <Label htmlFor="gas-yes" className="font-normal">YES</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="no" id="gas-no" />
                    <Label htmlFor="gas-no" className="font-normal">NO</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Stall / Vehicle Preference</Label>
                <RadioGroup defaultValue="stall">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="mobile" id="mobile" />
                    <Label htmlFor="mobile" className="font-normal">Mobile unit/ vehicle *</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="stall" id="stall" />
                    <Label htmlFor="stall" className="font-normal">Stall (3x3m)</Label>
                  </div>
                </RadioGroup>
                <p className="text-sm text-muted-foreground mt-2">* If trading from a mobile unit, please provide dimensions (e.g. 2x4m):</p>
                <Input placeholder="Vehicle Dimensions" className="max-w-xs" />
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Your Contact Details</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input id="contactName" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telephone No. *</Label>
                  <Input id="phone" type="tel" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail Address *</Label>
                <Input id="email" type="email" required />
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
