import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface ApplicationFormData {
  selectedMarkets: string[];
  tradingDates: string;
  companyName: string;
  proposedOffer: string;
  website: string;
  socialMedia: string;
  uniqueDescription: string;
  experience: string;
  qualityStandards: string[];
  powerRequirements: string;
  gasUsage: string;
  stallPreference: string;
  vehicleDimensions: string;
  invoiceAddress: string;
  invoiceCity: string;
  invoiceCounty: string;
  invoicePostcode: string;
  contactName: string;
  phone: string;
  email: string;
}

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState<ApplicationFormData>({
    selectedMarkets: [],
    tradingDates: "regular",
    companyName: "",
    proposedOffer: "",
    website: "",
    socialMedia: "",
    uniqueDescription: "",
    experience: "",
    qualityStandards: [],
    powerRequirements: "0-500w",
    gasUsage: "no",
    stallPreference: "stall",
    vehicleDimensions: "",
    invoiceAddress: "",
    invoiceCity: "",
    invoiceCounty: "",
    invoicePostcode: "",
    contactName: "",
    phone: "",
    email: "",
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ApplicationFormData) => {
      const response = await apiRequest("POST", "/api/trader-applications", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Application Submitted",
        description: "Thank you for your interest. We will review your application and get back to you.",
      });
      setSubmitted(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Submission Failed",
        description: error.message || "There was an error submitting your application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleMarketChange = (market: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      selectedMarkets: checked 
        ? [...prev.selectedMarkets, market]
        : prev.selectedMarkets.filter(m => m !== market)
    }));
  };

  const handleQualityChange = (quality: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      qualityStandards: checked
        ? [...prev.qualityStandards, quality]
        : prev.qualityStandards.filter(q => q !== quality)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const { data: availableMarkets = [] } = useQuery<{ id: string; name: string; location: string }[]>({
    queryKey: ["/api/markets"],
    queryFn: async () => {
      const res = await fetch("/api/markets");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const markets = availableMarkets.map(m => ({
    id: String(m.id),
    label: `${m.name}${m.location ? `, ${m.location}` : ""}`,
  }));

  const qualityOptions = [
    { id: "q-organic", label: "Organic or Biodynamic" },
    { id: "q-freerange", label: "Free-range" },
    { id: "q-rspca", label: "RSPCA Freedom Food Certified" },
    { id: "q-fish", label: "Sustainable/MSC Fish" },
    { id: "q-fairtrade", label: "Fair Trade Certified" },
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-muted/20 py-12 px-4 sm:px-6 lg:px-8 flex justify-center items-start">
        <Card className="w-full max-w-xl mt-16 animate-in slide-in-from-bottom-4 duration-500">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-4">
              <CheckCircle2 className="h-16 w-16 text-green-600" />
            </div>
            <CardTitle className="text-3xl font-serif" data-testid="text-application-submitted">Application Submitted</CardTitle>
            <CardDescription className="text-base mt-2">
              Thank you for your interest in trading at Real Food Festivals. Your application has been received and our team will review it shortly. We will be in touch with you via email once a decision has been made.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pt-4">
            <Link href="/login">
              <Button variant="outline" size="lg" className="font-serif" data-testid="button-back-to-login">
                <ArrowLeft className="h-4 w-4 mr-2" /> Back to Login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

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
                  {markets.map(market => (
                    <div key={market.id} className="flex items-center space-x-2">
                      <Checkbox 
                        id={market.id}
                        checked={formData.selectedMarkets.includes(market.label)}
                        onCheckedChange={(checked) => handleMarketChange(market.label, checked as boolean)}
                        data-testid={`checkbox-${market.id}`}
                      />
                      <Label htmlFor={market.id} className="font-normal">{market.label}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label>Dates: *</Label>
                <RadioGroup 
                  value={formData.tradingDates} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, tradingDates: value }))}
                >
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
                <Input 
                  id="companyName" 
                  required 
                  value={formData.companyName}
                  onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                  autoComplete="organization"
                  data-testid="input-company-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="offer">Proposed Offer You Will Be Selling *</Label>
                <Textarea 
                  id="offer" 
                  placeholder="Please outline your proposed product range, or menu" 
                  className="min-h-[100px]"
                  required 
                  value={formData.proposedOffer}
                  onChange={(e) => setFormData(prev => ({ ...prev, proposedOffer: e.target.value }))}
                  autoComplete="off"
                  data-testid="input-proposed-offer"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website *</Label>
                  <Input 
                    id="website" 
                    placeholder="https://..." 
                    required 
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    autoComplete="url"
                    data-testid="input-website"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social">Social Media Handles *</Label>
                  <Input 
                    id="social" 
                    placeholder="@yourhandle" 
                    required 
                    value={formData.socialMedia}
                    onChange={(e) => setFormData(prev => ({ ...prev, socialMedia: e.target.value }))}
                    autoComplete="off"
                    data-testid="input-social-media"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="unique">What is different, unique or special about your business? *</Label>
                <Textarea 
                  id="unique" 
                  required 
                  className="min-h-[80px]"
                  value={formData.uniqueDescription}
                  onChange={(e) => setFormData(prev => ({ ...prev, uniqueDescription: e.target.value }))}
                  autoComplete="off"
                  data-testid="input-unique-description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="experience">Experience</Label>
                <Textarea 
                  id="experience" 
                  placeholder="Please list any other festivals or markets you have recently traded at"
                  value={formData.experience}
                  onChange={(e) => setFormData(prev => ({ ...prev, experience: e.target.value }))}
                  autoComplete="off"
                  data-testid="input-experience"
                />
              </div>
            </div>

            {/* Quality & Welfare */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Quality & Welfare Standards</h3>
              <div className="space-y-3">
                <Label>Please select any of the below which apply to your ingredients:</Label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {qualityOptions.map(option => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <Checkbox 
                        id={option.id}
                        checked={formData.qualityStandards.includes(option.label)}
                        onCheckedChange={(checked) => handleQualityChange(option.label, checked as boolean)}
                        data-testid={`checkbox-${option.id}`}
                      />
                      <Label htmlFor={option.id} className="font-normal">{option.label}</Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Logistics */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Logistics</h3>
              
              <div className="space-y-3">
                <Label>Power Requirements (NB. power is limited and NOT available at Duke of York Square)</Label>
                <RadioGroup 
                  value={formData.powerRequirements}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, powerRequirements: value }))}
                >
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
                <RadioGroup 
                  value={formData.gasUsage}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, gasUsage: value }))}
                >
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
                <RadioGroup 
                  value={formData.stallPreference}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, stallPreference: value }))}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="stall" id="stall" />
                    <Label htmlFor="stall" className="font-normal">Market stall (provided)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="mobile" id="mobile" />
                    <Label htmlFor="mobile" className="font-normal">Mobile unit / vehicle</Label>
                  </div>
                </RadioGroup>
                <p className="text-sm text-muted-foreground mt-2">Hot food traders are expected to bring their own gazebos. If trading from a mobile unit, please provide dimensions (e.g. 2x4m):</p>
                {formData.stallPreference === "mobile" && (
                  <Input 
                    placeholder="Vehicle Dimensions" 
                    className="max-w-xs"
                    value={formData.vehicleDimensions}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicleDimensions: e.target.value }))}
                    autoComplete="off"
                    data-testid="input-vehicle-dimensions"
                  />
                )}
              </div>
            </div>

            {/* Invoicing Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Invoicing Details</h3>
              <p className="text-sm text-muted-foreground">Please provide the registered business address for invoicing purposes.</p>
              
              <div className="space-y-2">
                <Label htmlFor="invoiceAddress">Street Address</Label>
                <Input 
                  id="invoiceAddress" 
                  value={formData.invoiceAddress}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoiceAddress: e.target.value }))}
                  autoComplete="street-address"
                  data-testid="input-invoice-address"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="invoiceCity">City</Label>
                  <Input 
                    id="invoiceCity" 
                    value={formData.invoiceCity}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoiceCity: e.target.value }))}
                    autoComplete="address-level2"
                    data-testid="input-invoice-city"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invoiceCounty">County</Label>
                  <Input 
                    id="invoiceCounty" 
                    value={formData.invoiceCounty}
                    onChange={(e) => setFormData(prev => ({ ...prev, invoiceCounty: e.target.value }))}
                    autoComplete="address-level1"
                    data-testid="input-invoice-county"
                  />
                </div>
              </div>

              <div className="space-y-2 max-w-xs">
                <Label htmlFor="invoicePostcode">Postcode</Label>
                <Input 
                  id="invoicePostcode" 
                  value={formData.invoicePostcode}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoicePostcode: e.target.value }))}
                  autoComplete="postal-code"
                  data-testid="input-invoice-postcode"
                />
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg border-b pb-2">Your Contact Details</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input 
                    id="contactName" 
                    required 
                    value={formData.contactName}
                    onChange={(e) => setFormData(prev => ({ ...prev, contactName: e.target.value }))}
                    autoComplete="name"
                    data-testid="input-contact-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Telephone No. *</Label>
                  <Input 
                    id="phone" 
                    type="tel" 
                    required 
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    autoComplete="tel"
                    data-testid="input-phone"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail Address *</Label>
                <Input 
                  id="email" 
                  type="email" 
                  required 
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  autoComplete="email"
                  data-testid="input-email"
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-lg font-serif" disabled={submitMutation.isPending} data-testid="button-submit-application">
              {submitMutation.isPending ? (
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
