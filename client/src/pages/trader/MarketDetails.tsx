import Layout from "@/components/Layout";
import { safeUrl } from "@/lib/safeUrl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation, useRoute } from "wouter";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { 
  ArrowLeft, 
  Loader2, 
  FileText, 
  ExternalLink, 
  MapPin, 
  Clock, 
  Calendar, 
  Phone, 
  Wifi, 
  Truck, 
  Trash2, 
  Droplets,
  LayoutGrid,
  AlertTriangle,
  Download,
  Zap,
  Eye,
  EyeOff
} from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Market } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface MarketWithCategory extends Market {
  categoryDetails?: {
    marketManualUrl: string | null;
    marketManualFileName: string | null;
    codeOfConductUrl: string | null;
    codeOfConductFileName: string | null;
    siteContacts?: string | null;
  } | null;
}

interface MarketDocument {
  id: string;
  marketId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
}

interface Invitation {
  id: string;
  traderId: string;
  marketId: string;
  status: string;
  stallNumber: string | null;
}

export default function MarketDetails() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [match, params] = useRoute("/market/:id");
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [market, setMarket] = useState<MarketWithCategory | null>(null);
  const [marketDocs, setMarketDocs] = useState<MarketDocument[]>([]);
  const [stallNumber, setStallNumber] = useState<string | null>(null);
  const [stallAmenities, setStallAmenities] = useState<string[]>([]);
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  
  const marketId = params?.id;

  useEffect(() => {
    if (marketId && user) {
      fetchAllData();
    }
  }, [marketId, user]);

  const fetchAllData = async () => {
    try {
      const [marketRes, docsRes] = await Promise.all([
        fetch(`/api/markets/${marketId}`),
        fetch(`/api/markets/${marketId}/documents`),
      ]);

      let marketData: MarketWithCategory | null = null;
      let assignedStallNumber: string | null = null;

      if (marketRes.ok) {
        marketData = await marketRes.json();
        setMarket(marketData);
      }

      if (docsRes.ok) {
        const docs = await docsRes.json();
        const traderVisible = docs.filter((d: MarketDocument) => 
          d.documentType === 'emergency_exit_route' || d.documentType === 'general'
        );
        setMarketDocs(traderVisible);
      }

      if (user?.entityId && user?.role === 'trader') {
        const invRes = await fetch(`/api/invitations/trader/${user.entityId}`);
        if (invRes.ok) {
          const invitations: Invitation[] = await invRes.json();
          const thisInvitation = invitations.find(inv => inv.marketId === marketId);
          if (thisInvitation?.stallNumber) {
            assignedStallNumber = thisInvitation.stallNumber;
            setStallNumber(assignedStallNumber);
          }
        }
      }

      if (marketData?.categoryId && assignedStallNumber) {
        try {
          const stallsRes = await fetch(`/api/stalls/category/${marketData.categoryId}`);
          if (stallsRes.ok) {
            const allStalls = await stallsRes.json();
            const myStall = allStalls.find((s: { number: string; amenities: string[] }) => s.number === assignedStallNumber);
            if (myStall?.amenities) {
              setStallAmenities(myStall.amenities);
            }
          }
        } catch {
        }
      }
    } catch (error) {
      console.error('Failed to fetch market data:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load market details. Please try again." });
    } finally {
      setIsLoading(false);
    }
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
          <Button variant="link" onClick={() => setLocation("/schedule")}>
            Return to Schedule
          </Button>
        </div>
      </Layout>
    );
  }

  const hasDocuments = market.categoryDetails?.marketManualUrl || market.categoryDetails?.codeOfConductUrl || marketDocs.length > 0;
  const hasFacilities = market.wasteFacilities || market.waterFacilities || market.loadingBays;
  const contactDetails = market.keyContactDetails || market.categoryDetails?.siteContacts || null;
  const hasContact = !!contactDetails;
  const hasWifi = market.wifiName || market.wifiPassword;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" aria-label="Go back" onClick={() => setLocation("/schedule")} data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-serif font-bold" data-testid="text-market-name">{market.name}</h1>
            <p className="text-muted-foreground">Market Details & Information</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> Market Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Date</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-market-date">
                    {format(parseISO(market.date), 'EEEE, d MMMM yyyy')}
                    {market.endDate && market.endDate !== market.date && (
                      <> — {format(parseISO(market.endDate), 'EEEE, d MMMM yyyy')}</>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Time</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-market-time">{market.startTime} — {market.endTime}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Location</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-market-location">{market.location}</p>
                </div>
              </div>
              {stallNumber && (
                <div className="flex items-start gap-3">
                  <LayoutGrid className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Your Stall</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <Badge variant="outline" data-testid="text-stall-number">Stall {stallNumber}</Badge>
                      {stallAmenities.includes('power') && (
                        <Badge variant="secondary" className="gap-1 bg-amber-50 text-amber-700 border-amber-200" data-testid="badge-power">
                          <Zap className="h-3 w-3" /> Power
                        </Badge>
                      )}
                      {stallAmenities.includes('water') && (
                        <Badge variant="secondary" className="gap-1 bg-blue-50 text-blue-700 border-blue-200" data-testid="badge-water">
                          <Droplets className="h-3 w-3" /> Water
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {hasContact && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Phone className="h-5 w-5 text-primary" /> Key Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap" data-testid="text-contacts">{contactDetails}</p>
            </CardContent>
          </Card>
        )}

        {hasWifi && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Wifi className="h-5 w-5 text-primary" /> Wi-Fi Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {market.wifiName && (
                  <div>
                    <p className="text-sm font-medium">Network Name</p>
                    <p className="text-sm text-muted-foreground font-mono bg-muted/50 rounded px-2 py-1 mt-1 inline-block" data-testid="text-wifi-name">{market.wifiName}</p>
                  </div>
                )}
                {market.wifiPassword && (
                  <div>
                    <p className="text-sm font-medium">Password</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm text-muted-foreground font-mono bg-muted/50 rounded px-2 py-1 inline-block" data-testid="text-wifi-password">
                        {showWifiPassword ? market.wifiPassword : '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022'}
                      </p>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowWifiPassword(v => !v)} data-testid="button-toggle-wifi-password">
                        {showWifiPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {hasFacilities && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Droplets className="h-5 w-5 text-primary" /> Facilities & Logistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {market.wasteFacilities && (
                <div className="flex items-start gap-3">
                  <Trash2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Waste Facilities</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-waste">{market.wasteFacilities}</p>
                  </div>
                </div>
              )}
              {market.waterFacilities && (
                <div className="flex items-start gap-3">
                  <Droplets className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Water Facilities</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-water">{market.waterFacilities}</p>
                  </div>
                </div>
              )}
              {market.loadingBays && (
                <div className="flex items-start gap-3">
                  <Truck className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Loading Bays</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-loading">{market.loadingBays}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {hasDocuments && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /> Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {market.categoryDetails?.marketManualUrl && (
                  <a
                    href={`${safeUrl(market.categoryDetails.marketManualUrl) || '#'}?view=true`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30 hover:bg-muted/60 transition-colors group"
                    data-testid="link-market-manual"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">Market Policy</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {market.categoryDetails.marketManualFileName || 'View document'}
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                  </a>
                )}
                {market.categoryDetails?.codeOfConductUrl && (
                  <a
                    href={`${safeUrl(market.categoryDetails.codeOfConductUrl) || '#'}?view=true`}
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
                {marketDocs.map(doc => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 p-4 rounded-lg border bg-muted/30"
                    data-testid={`doc-row-${doc.id}`}
                  >
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${doc.documentType === 'emergency_exit_route' ? 'bg-red-100' : 'bg-primary/10'}`}>
                      {doc.documentType === 'emergency_exit_route' ? (
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                      ) : (
                        <FileText className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {doc.documentType === 'emergency_exit_route' ? 'Emergency Exit Route' : doc.fileName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{doc.fileName}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a href={`${safeUrl(doc.fileUrl) || '#'}?view=true`} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="sm" data-testid={`button-view-doc-${doc.id}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>
                      <a href={safeUrl(doc.fileUrl) || '#'} download={doc.fileName}>
                        <Button variant="ghost" size="sm" data-testid={`button-download-doc-${doc.id}`}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
