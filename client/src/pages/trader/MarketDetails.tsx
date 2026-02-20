import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useRoute } from "wouter";
import { useState, useEffect } from "react";
import { Plus, Trash2, ArrowLeft, Loader2, FileText, ExternalLink, Download } from "lucide-react";
import type { Market } from "@shared/schema";

interface MarketWithCategory extends Market {
  categoryDetails?: {
    marketManualUrl: string | null;
    marketManualFileName: string | null;
    codeOfConductUrl: string | null;
    codeOfConductFileName: string | null;
  } | null;
}

export default function MarketDetails() {
  const [match, params] = useRoute("/market/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [market, setMarket] = useState<MarketWithCategory | null>(null);
  
  const marketId = params?.id;

  useEffect(() => {
    if (marketId) {
      fetchMarket();
    }
  }, [marketId]);

  const fetchMarket = async () => {
    try {
      const res = await fetch(`/api/markets/${marketId}`);
      if (res.ok) {
        const data = await res.json();
        setMarket(data);
      }
    } catch (error) {
      console.error('Failed to fetch market:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const [staff, setStaff] = useState([{ name: "", role: "" }]);

  const addStaff = () => {
    setStaff([...staff, { name: "", role: "" }]);
  };

  const removeStaff = (index: number) => {
    setStaff(staff.filter((_, i) => i !== index));
  };

  const updateStaff = (index: number, field: 'name' | 'role', value: string) => {
    const newStaff = [...staff];
    newStaff[index][field] = value;
    setStaff(newStaff);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    setTimeout(() => {
      toast({
        title: "Details Updated",
        description: "Your operational details for the upcoming market have been saved.",
      });
      setLocation("/dashboard");
    }, 1000);
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!market) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Market not found.</p>
          <Button variant="link" onClick={() => setLocation("/dashboard")}>
            Return to Dashboard
          </Button>
        </div>
      </Layout>
    );
  }

  const hasDocuments = market.categoryDetails?.marketManualUrl || market.categoryDetails?.codeOfConductUrl;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setLocation("/dashboard")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-serif font-bold">Market Logistics</h1>
            <p className="text-muted-foreground">Confirm details for {market.name} on {market.date}</p>
          </div>
        </div>

        {hasDocuments && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Market Documents
              </CardTitle>
              <CardDescription>Important documents for this market - please review before attending.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {market.categoryDetails?.marketManualUrl && (
                  <a
                    href={market.categoryDetails.marketManualUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30 hover:bg-muted/60 transition-colors group"
                    data-testid="link-market-manual"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">Market Manual</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {market.categoryDetails.marketManualFileName || 'View document'}
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                  </a>
                )}
                {market.categoryDetails?.codeOfConductUrl && (
                  <a
                    href={market.categoryDetails.codeOfConductUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30 hover:bg-muted/60 transition-colors group"
                    data-testid="link-code-of-conduct"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">Code of Conduct</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {market.categoryDetails.codeOfConductFileName || 'View document'}
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Operational Details</CardTitle>
              <CardDescription>Please provide accurate information for our logistics team.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-4">
                <Label>Staff On Site</Label>
                <div className="space-y-3">
                  {staff.map((member, index) => (
                    <div key={index} className="flex gap-3 animate-in fade-in slide-in-from-top-2">
                      <div className="flex-1">
                        <Input 
                          placeholder="Full Name" 
                          value={member.name}
                          onChange={(e) => updateStaff(index, 'name', e.target.value)}
                          required
                          data-testid={`input-staff-name-${index}`}
                        />
                      </div>
                      <div className="flex-1">
                        <Input 
                          placeholder="Role (e.g. Manager, Server)" 
                          value={member.role}
                          onChange={(e) => updateStaff(index, 'role', e.target.value)}
                          data-testid={`input-staff-role-${index}`}
                        />
                      </div>
                      {staff.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeStaff(index)} className="text-destructive hover:text-destructive/90" data-testid={`button-remove-staff-${index}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={addStaff} className="w-full border-dashed" data-testid="button-add-staff">
                    <Plus className="h-4 w-4 mr-2" /> Add Staff Member
                  </Button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="arrival">Arrival Time</Label>
                  <select 
                    id="arrival" 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    required
                    data-testid="select-arrival-time"
                  >
                    <option value="">Select time...</option>
                    <option>07:00 AM</option>
                    <option>07:30 AM</option>
                    <option>08:00 AM</option>
                    <option>08:30 AM</option>
                    <option>09:00 AM</option>
                  </select>
                  <p className="text-xs text-muted-foreground">Market opens at 10:00 AM. Setup must be complete by 09:45 AM.</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="vehicle">Vehicle Registration</Label>
                  <Input id="vehicle" placeholder="Registration Plate" data-testid="input-vehicle" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="equipment">Equipment List</Label>
                <Textarea 
                  id="equipment" 
                  placeholder="List any large equipment you are bringing (e.g. Fridge, Oven, Display unit)..." 
                  className="min-h-[100px]"
                  data-testid="textarea-equipment"
                />
                <p className="text-xs text-muted-foreground">We need this to ensure you have adequate space and power.</p>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setLocation("/dashboard")} data-testid="button-cancel">Cancel</Button>
                <Button type="submit" disabled={isSubmitting} data-testid="button-submit">
                  {isSubmitting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                  Submit Details
                </Button>
              </div>

            </CardContent>
          </Card>
        </form>
      </div>
    </Layout>
  );
}
