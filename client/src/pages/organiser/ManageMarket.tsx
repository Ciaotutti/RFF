import { useState, useEffect, useRef, useMemo } from "react";
import { useRoute } from "wouter";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  ArrowLeft,
  Save,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  UserPlus,
  Loader2,
  Filter,
  X,
  Upload,
  FileText,
  Wifi,
  Phone,
  Droplets,
  Truck,
  Download
} from "lucide-react";
import { Link } from "wouter";
import type { Market, TraderListItem, TraderMarketInvitation, MarketDocument } from "@shared/schema";
import { MARKET_DOCUMENT_TYPE_LABELS, type MarketDocumentType } from "@shared/schema";

const FALLBACK_CATEGORY_OPTIONS = [
  "Craft", "Produce", "Bakery", "Drinks", "Hot Food", "Street Food", "Desserts", "Other"
];

const DIETARY_FILTER_OPTIONS = [
  { value: "vegan", label: "Vegan" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "gluten-free", label: "Gluten-Free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
  { value: "dairy-free", label: "Dairy-Free" },
  { value: "nut-free", label: "Nut-Free" },
];

const POWER_FILTER_OPTIONS = [
  { value: "none", label: "No power needed" },
  { value: "0-500w", label: "0-500W" },
  { value: "500-1000w", label: "500W-1kW" },
  { value: "1000-2000w", label: "1kW-2kW" },
  { value: "2000w+", label: "2kW+" },
];

const STALL_SIZE_OPTIONS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "extra-large", label: "Extra Large" },
];

const QUALITY_FILTER_OPTIONS = [
  { value: "Organic or Biodynamic", label: "Organic / Biodynamic" },
  { value: "Free-range", label: "Free-range" },
  { value: "RSPCA Freedom Food Certified", label: "RSPCA Certified" },
  { value: "Sustainable/MSC Fish", label: "Sustainable Fish" },
  { value: "Fair Trade Certified", label: "Fair Trade" },
];

interface TraderFilters {
  categories: string[];
  dietaryOptions: string[];
  powerRequirements: string[];
  stallSizes: string[];
  qualityStandards: string[];
  waterRequired: boolean | null;
  gasUsage: boolean | null;
}

const emptyFilters: TraderFilters = {
  categories: [],
  dietaryOptions: [],
  powerRequirements: [],
  stallSizes: [],
  qualityStandards: [],
  waterRequired: null,
  gasUsage: null,
};

export default function ManageMarket() {
  const [match, params] = useRoute("/organiser/market/:id");
  const id = params?.id;
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  
  const [market, setMarket] = useState<Market | null>(null);
  const [capacityValue, setCapacityValue] = useState<string>('');
  const [allTraders, setAllTraders] = useState<TraderListItem[]>([]);
  const [invitations, setInvitations] = useState<TraderMarketInvitation[]>([]);
  const [marketDocs, setMarketDocs] = useState<MarketDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInviting, setIsInviting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedTraders, setSelectedTraders] = useState<string[]>([]);
  const [stallNumbers, setStallNumbers] = useState<Record<string, string>>({});
  const [eventStatus, setEventStatus] = useState<string>("");
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [isSavingMarketInfo, setIsSavingMarketInfo] = useState(false);
  const [marketName, setMarketName] = useState<string>("");
  const [marketDate, setMarketDate] = useState<string>("");
  const [marketEndDate, setMarketEndDate] = useState<string>("");
  const [marketStartTime, setMarketStartTime] = useState<string>("");
  const [marketEndTime, setMarketEndTime] = useState<string>("");
  const [marketLocation, setMarketLocation] = useState<string>("");
  const [marketDescription, setMarketDescription] = useState<string>("");
  const [filters, setFilters] = useState<TraderFilters>({ ...emptyFilters });
  const [showFilters, setShowFilters] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadDocType, setUploadDocType] = useState<MarketDocumentType>("general");

  useEffect(() => {
    if (id) {
      fetchData();
    } else {
      setIsLoading(false);
    }
  }, [id]);

  const fetchData = async () => {
    try {
      const [marketRes, tradersRes, invitationsRes, docsRes] = await Promise.all([
        fetch(`/api/markets/${id}`),
        fetch('/api/traders'),
        fetch(`/api/invitations/market/${id}`),
        fetch(`/api/markets/${id}/documents`)
      ]);
      
      if (marketRes.ok) {
        const marketData = await marketRes.json();
        setMarket(marketData);
        setCapacityValue(String(marketData.capacity || ''));
        setEventStatus(marketData.status || "upcoming");
        setMarketName(marketData.name || "");
        setMarketDate(marketData.date || "");
        setMarketEndDate(marketData.endDate || "");
        setMarketStartTime(marketData.startTime || "");
        setMarketEndTime(marketData.endTime || "");
        setMarketLocation(marketData.location || "");
        setMarketDescription(marketData.description || "");
      }
      if (tradersRes.ok) {
        const tradersData = await tradersRes.json();
        setAllTraders(tradersData);
      }
      if (invitationsRes.ok) {
        const invitationsData = await invitationsRes.json();
        setInvitations(invitationsData);
      }
      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setMarketDocs(docsData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDocUpload = async (file: File) => {
    if (!id) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', uploadDocType);
      const res = await fetch(`/api/markets/${id}/documents`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const doc = await res.json();
        setMarketDocs(prev => [...prev, doc]);
        toast({ title: "Document Uploaded", description: `${file.name} has been uploaded.` });
      } else {
        throw new Error('Upload failed');
      }
    } catch {
      toast({ title: "Error", description: "Failed to upload document.", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/markets/${id}/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        setMarketDocs(prev => prev.filter(d => d.id !== docId));
        toast({ title: "Document Removed" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to delete document.", variant: "destructive" });
    }
  };

  const traderCategories = useMemo(() => Array.from(new Set(allTraders.map(t => t.category).filter(Boolean))), [allTraders]);
  const categoryOptions = useMemo(() => traderCategories.length > 0 ? traderCategories : FALLBACK_CATEGORY_OPTIONS, [traderCategories]);

  const invitedTraderIds = invitations.map(inv => inv.traderId);
  const uninvitedTraders = allTraders.filter(t => !invitedTraderIds.includes(t.id));
  const invitedTraders = allTraders.filter(t => invitedTraderIds.includes(t.id));

  const activeFilterCount = 
    filters.categories.length + 
    filters.dietaryOptions.length + 
    filters.powerRequirements.length + 
    filters.stallSizes.length + 
    filters.qualityStandards.length + 
    (filters.waterRequired !== null ? 1 : 0) + 
    (filters.gasUsage !== null ? 1 : 0);

  const availableTraders = useMemo(() => uninvitedTraders.filter(trader => {
    if (filters.categories.length > 0) {
      if (!filters.categories.some(c => trader.category?.toLowerCase() === c.toLowerCase())) return false;
    }
    if (filters.dietaryOptions.length > 0) {
      if (!filters.dietaryOptions.some(d => trader.dietaryOptions?.includes(d))) return false;
    }
    if (filters.powerRequirements.length > 0) {
      if (!filters.powerRequirements.includes(trader.powerRequirements || "none")) return false;
    }
    if (filters.stallSizes.length > 0) {
      if (!filters.stallSizes.includes(trader.stallSize || "")) return false;
    }
    if (filters.qualityStandards.length > 0) {
      if (!filters.qualityStandards.some(q => trader.qualityStandards?.includes(q))) return false;
    }
    if (filters.waterRequired !== null) {
      if ((trader.waterRequired ?? false) !== filters.waterRequired) return false;
    }
    if (filters.gasUsage !== null) {
      if ((trader.gasUsage ?? false) !== filters.gasUsage) return false;
    }
    return true;
  }), [uninvitedTraders, filters]);

  const toggleArrayFilter = (key: keyof Pick<TraderFilters, 'categories' | 'dietaryOptions' | 'powerRequirements' | 'stallSizes' | 'qualityStandards'>, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key].includes(value) ? prev[key].filter(v => v !== value) : [...prev[key], value]
    }));
  };

  const clearFilters = () => {
    setFilters({ ...emptyFilters });
  };

  const handleInviteTraders = async () => {
    if (selectedTraders.length === 0 || !id) return;
    setIsInviting(true);
    
    try {
      const invitePromises = selectedTraders.map(traderId =>
        fetch('/api/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId,
            marketId: id,
            status: 'pending',
            stallNumber: stallNumbers[traderId]
          })
        })
      );
      
      await Promise.all(invitePromises);
      
      toast({
        title: "Traders Invited",
        description: `${selectedTraders.length} trader(s) have been invited to this market.`
      });
      
      setSelectedTraders([]);
      setStallNumbers({});
      setInviteOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to invite traders. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsInviting(false);
    }
  };

  const handleSaveStatus = async () => {
    if (!id || !eventStatus) return;
    setIsSavingStatus(true);
    
    try {
      const response = await fetch(`/api/markets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: eventStatus })
      });
      
      if (response.ok) {
        const updatedMarket = await response.json();
        setMarket(updatedMarket);
        toast({
          title: "Status Updated",
          description: `Event status changed to ${eventStatus}.`
        });
      } else {
        throw new Error('Failed to update status');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save status. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSavingStatus(false);
    }
  };

  const handleSaveMarketInfo = async () => {
    if (!id) return;

    if (!marketName.trim() || !marketDate || !marketEndDate || !marketStartTime || !marketEndTime || !marketLocation.trim()) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields (name, start date, end date, start time, end time, location).",
        variant: "destructive"
      });
      return;
    }

    setIsSavingMarketInfo(true);

    try {
      const response = await fetch(`/api/markets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: marketName,
          date: marketDate,
          endDate: marketEndDate || undefined,
          startTime: marketStartTime,
          endTime: marketEndTime,
          location: marketLocation,
          description: marketDescription,
        })
      });

      if (response.ok) {
        const updatedMarket = await response.json();
        setMarket(updatedMarket);
        setMarketName(updatedMarket.name || "");
        setMarketDate(updatedMarket.date || "");
        setMarketEndDate(updatedMarket.endDate || "");
        setMarketStartTime(updatedMarket.startTime || "");
        setMarketEndTime(updatedMarket.endTime || "");
        setMarketLocation(updatedMarket.location || "");
        setMarketDescription(updatedMarket.description || "");
        toast({
          title: "Changes Saved",
          description: "Market information has been updated."
        });
      } else {
        throw new Error('Failed to save market info');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save changes. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSavingMarketInfo(false);
    }
  };

  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </OrganiserLayout>
    );
  }

  if (!market) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold">Market not found</h2>
          <Link href="/organiser/events">
            <Button variant="outline" className="mt-4">Back to Events</Button>
          </Link>
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/organiser/events">
            <Button variant="ghost" size="icon" aria-label="Go back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif font-bold text-foreground">{market.name}</h1>
              <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'}>
                {market.status}
              </Badge>
            </div>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <Calendar className="h-4 w-4" /> {market.date}
              <span className="text-slate-300">|</span>
              <MapPin className="h-4 w-4" /> {market.location}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Cancel Event
            </Button>
            <Button onClick={handleSaveMarketInfo} disabled={isSavingMarketInfo}>
              {isSavingMarketInfo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Save Changes
            </Button>
          </div>
        </div>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
            <TabsTrigger 
              value="details" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Event Details
            </TabsTrigger>
            <TabsTrigger 
              value="traders" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Traders & Allocations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Market Information</CardTitle>
                  <CardDescription>Basic details about this market event.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Event Name</Label>
                    <Input data-testid="input-market-name" value={marketName} onChange={(e) => setMarketName(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <DatePicker data-testid="input-market-date" value={marketDate} onChange={(e) => setMarketDate(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label>End Date</Label>
                      <DatePicker data-testid="input-market-end-date" value={marketEndDate} onChange={(e) => setMarketEndDate(e.target.value)} required />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Time</Label>
                      <Input data-testid="input-market-start-time" type="time" value={marketStartTime} onChange={(e) => setMarketStartTime(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Input data-testid="input-market-end-time" type="time" value={marketEndTime} onChange={(e) => setMarketEndTime(e.target.value)} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Location / Address</Label>
                    <Input data-testid="input-market-location" value={marketLocation} onChange={(e) => setMarketLocation(e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label>Description / Bio</Label>
                    <Textarea 
                      data-testid="input-market-description"
                      className="min-h-[120px]" 
                      value={marketDescription}
                      onChange={(e) => setMarketDescription(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">This description will be visible to traders and on the public page.</p>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Capacity</CardTitle>
                    <CardDescription>Manage stall availability.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Total Stalls</Label>
                      <Input
                        type="number"
                        value={capacityValue}
                        data-testid="input-manage-capacity"
                        onChange={(e) => setCapacityValue(e.target.value)}
                        onBlur={(e) => {
                          const val = e.target.value;
                          if (val && val !== String(market.capacity)) {
                            fetch(`/api/markets/${id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ capacity: val })
                            }).then(res => {
                              if (!res.ok) throw new Error("Failed to update");
                              return res.json();
                            }).then(updated => {
                              setMarket(updated);
                              setCapacityValue(String(updated.capacity || ''));
                              toast({ title: "Capacity updated" });
                            }).catch(() => {
                              toast({ title: "Failed to update capacity", variant: "destructive" });
                            });
                          }
                        }}
                      />
                    </div>
                    
                    <div className="pt-2">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-muted-foreground">Current Occupancy</span>
                        <span className="font-medium" data-testid="text-occupancy">{invitations.length} / {capacityValue || market.capacity}</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary" 
                          style={{ width: `${(invitations.length / parseInt(capacityValue || market.capacity || '50')) * 100}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Event Status</Label>
                      <Select value={eventStatus} onValueChange={setEventStatus}>
                        <SelectTrigger data-testid="select-event-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upcoming">Upcoming</SelectItem>
                          <SelectItem value="active">Live Now</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      onClick={handleSaveStatus} 
                      disabled={isSavingStatus || eventStatus === market.status}
                      className="w-full"
                      data-testid="button-save-status"
                    >
                      {isSavingStatus ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                      ) : (
                        <><Save className="mr-2 h-4 w-4" /> Save Changes</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Droplets className="h-4 w-4" /> Facilities</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Waste Facilities</Label>
                    <Textarea
                      defaultValue={market.wasteFacilities || ''}
                      placeholder="Describe waste disposal arrangements..."
                      data-testid="input-manage-waste"
                      onBlur={(e) => {
                        fetch(`/api/markets/${id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ wasteFacilities: e.target.value || null })
                        });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Water Facilities</Label>
                    <Textarea
                      defaultValue={market.waterFacilities || ''}
                      placeholder="Describe water supply arrangements..."
                      data-testid="input-manage-water"
                      onBlur={(e) => {
                        fetch(`/api/markets/${id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ waterFacilities: e.target.value || null })
                        });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Loading Bays</Label>
                    <Textarea
                      defaultValue={market.loadingBays || ''}
                      placeholder="Describe loading bay locations and access..."
                      data-testid="input-manage-loading"
                      onBlur={(e) => {
                        fetch(`/api/markets/${id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ loadingBays: e.target.value || null })
                        });
                      }}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Phone className="h-4 w-4" /> Contact & Wi-Fi</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Key Contact Details</Label>
                    <Textarea
                      defaultValue={market.keyContactDetails || ''}
                      placeholder="Names, phone numbers, roles..."
                      data-testid="input-manage-contacts"
                      onBlur={(e) => {
                        fetch(`/api/markets/${id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ keyContactDetails: e.target.value || null })
                        });
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1"><Wifi className="h-3 w-3" /> Wi-Fi Name</Label>
                      <Input
                        defaultValue={market.wifiName || ''}
                        placeholder="Network name"
                        data-testid="input-manage-wifi-name"
                        onBlur={(e) => {
                          fetch(`/api/markets/${id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ wifiName: e.target.value || null })
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Wi-Fi Password</Label>
                      <Input
                        defaultValue={market.wifiPassword || ''}
                        placeholder="Network password"
                        data-testid="input-manage-wifi-password"
                        onBlur={(e) => {
                          fetch(`/api/markets/${id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ wifiPassword: e.target.value || null })
                          });
                        }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4" /> Market Documents</CardTitle>
                  <CardDescription>Upload emergency exit routes, permits, and other documents.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={uploadDocType} onValueChange={(v) => setUploadDocType(v as MarketDocumentType)}>
                    <SelectTrigger className="w-[180px]" data-testid="select-doc-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(MARKET_DOCUMENT_TYPE_LABELS) as [MarketDocumentType, string][]).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDocUpload(file);
                    }}
                    data-testid="input-doc-file"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-upload-doc"
                  >
                    {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    Upload
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {marketDocs.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground border border-dashed rounded-lg">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No documents uploaded yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {marketDocs.map(doc => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`doc-row-${doc.id}`}>
                        <div className="flex items-center gap-3">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">{doc.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {MARKET_DOCUMENT_TYPE_LABELS[doc.documentType as MarketDocumentType] || doc.documentType}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="sm" data-testid={`button-download-doc-${doc.id}`}>
                              <Download className="h-4 w-4" />
                            </Button>
                          </a>
                          <Button variant="ghost" size="sm" onClick={() => handleDeleteDoc(doc.id)} data-testid={`button-delete-doc-${doc.id}`}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="traders" className="space-y-6 pt-6">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle>Trader Bookings</CardTitle>
                  <CardDescription>Manage approvals and rejections for this event.</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm">Download List</Button>
                  <Dialog open={inviteOpen} onOpenChange={(open) => {
                      setInviteOpen(open);
                      if (!open) {
                        setFilters({ ...emptyFilters });
                        setShowFilters(false);
                        setSelectedTraders([]);
                        setStallNumbers({});
                      }
                    }}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <UserPlus className="mr-2 h-4 w-4" /> Invite Traders
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px]">
                      <DialogHeader>
                        <DialogTitle>Invite Traders</DialogTitle>
                        <DialogDescription>
                          Select traders to invite to this market. Use filters to find specific types of traders.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="border-b pb-3">
                        <div className="flex items-center justify-between mb-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowFilters(!showFilters)}
                            data-testid="button-toggle-filters"
                          >
                            <Filter className="mr-2 h-4 w-4" />
                            Filters
                            {activeFilterCount > 0 && (
                              <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">{activeFilterCount}</Badge>
                            )}
                          </Button>
                          {activeFilterCount > 0 && (
                            <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
                              <X className="mr-1 h-3 w-3" /> Clear all
                            </Button>
                          )}
                        </div>

                        {showFilters && (
                          <div className="space-y-3 pt-2">
                            <div>
                              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</Label>
                              <div className="flex flex-wrap gap-1.5">
                                {categoryOptions.map(cat => (
                                  <Badge
                                    key={cat}
                                    variant={filters.categories.includes(cat) ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => toggleArrayFilter('categories', cat)}
                                    data-testid={`filter-category-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                                  >
                                    {cat}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Dietary Options</Label>
                              <div className="flex flex-wrap gap-1.5">
                                {DIETARY_FILTER_OPTIONS.map(opt => (
                                  <Badge
                                    key={opt.value}
                                    variant={filters.dietaryOptions.includes(opt.value) ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => toggleArrayFilter('dietaryOptions', opt.value)}
                                    data-testid={`filter-dietary-${opt.value}`}
                                  >
                                    {opt.label}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Power Requirements</Label>
                              <div className="flex flex-wrap gap-1.5">
                                {POWER_FILTER_OPTIONS.map(opt => (
                                  <Badge
                                    key={opt.value}
                                    variant={filters.powerRequirements.includes(opt.value) ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => toggleArrayFilter('powerRequirements', opt.value)}
                                    data-testid={`filter-power-${opt.value}`}
                                  >
                                    {opt.label}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Stall Size</Label>
                              <div className="flex flex-wrap gap-1.5">
                                {STALL_SIZE_OPTIONS.map(opt => (
                                  <Badge
                                    key={opt.value}
                                    variant={filters.stallSizes.includes(opt.value) ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => toggleArrayFilter('stallSizes', opt.value)}
                                    data-testid={`filter-stall-${opt.value}`}
                                  >
                                    {opt.label}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">Quality Standards</Label>
                              <div className="flex flex-wrap gap-1.5">
                                {QUALITY_FILTER_OPTIONS.map(opt => (
                                  <Badge
                                    key={opt.value}
                                    variant={filters.qualityStandards.includes(opt.value) ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => toggleArrayFilter('qualityStandards', opt.value)}
                                    data-testid={`filter-quality-${opt.value.toLowerCase().replace(/[\s/]+/g, '-')}`}
                                  >
                                    {opt.label}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div className="flex gap-4">
                              <div className="flex items-center gap-2">
                                <Label className="text-xs font-medium text-muted-foreground">Needs Water</Label>
                                <div className="flex gap-1">
                                  <Badge
                                    variant={filters.waterRequired === true ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => setFilters(prev => ({ ...prev, waterRequired: prev.waterRequired === true ? null : true }))}
                                    data-testid="filter-water-yes"
                                  >
                                    Yes
                                  </Badge>
                                  <Badge
                                    variant={filters.waterRequired === false ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => setFilters(prev => ({ ...prev, waterRequired: prev.waterRequired === false ? null : false }))}
                                    data-testid="filter-water-no"
                                  >
                                    No
                                  </Badge>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Label className="text-xs font-medium text-muted-foreground">Uses Gas</Label>
                                <div className="flex gap-1">
                                  <Badge
                                    variant={filters.gasUsage === true ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => setFilters(prev => ({ ...prev, gasUsage: prev.gasUsage === true ? null : true }))}
                                    data-testid="filter-gas-yes"
                                  >
                                    Yes
                                  </Badge>
                                  <Badge
                                    variant={filters.gasUsage === false ? "default" : "outline"}
                                    className="cursor-pointer text-xs"
                                    onClick={() => setFilters(prev => ({ ...prev, gasUsage: prev.gasUsage === false ? null : false }))}
                                    data-testid="filter-gas-no"
                                  >
                                    No
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {activeFilterCount > 0 && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Showing {availableTraders.length} of {uninvitedTraders.length} available traders
                          </p>
                        )}
                      </div>

                      <div className="max-h-[300px] overflow-y-auto space-y-2 py-2">
                        {availableTraders.length === 0 ? (
                          <p className="text-center text-muted-foreground py-4">
                            {activeFilterCount > 0 ? "No traders match the selected filters" : "No traders available to invite"}
                          </p>
                        ) : (
                          availableTraders.map(trader => (
                            <div
                              key={trader.id}
                              className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${
                                selectedTraders.includes(trader.id) ? 'border-primary bg-primary/5' : ''
                              }`}
                              onClick={() => {
                                setSelectedTraders(prev =>
                                  prev.includes(trader.id)
                                    ? prev.filter(id => id !== trader.id)
                                    : [...prev, trader.id]
                                );
                              }}
                            >
                              <Checkbox checked={selectedTraders.includes(trader.id)} />
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                                {trader.businessName.substring(0, 2).toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm">{trader.businessName}</h4>
                                <p className="text-xs text-muted-foreground">{trader.category}</p>
                              </div>
                              <div className="flex flex-wrap gap-1 max-w-[150px] justify-end">
                                {trader.dietaryOptions && trader.dietaryOptions.length > 0 && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{trader.dietaryOptions[0]}{trader.dietaryOptions.length > 1 ? ` +${trader.dietaryOptions.length - 1}` : ''}</Badge>
                                )}
                                {trader.powerRequirements && trader.powerRequirements !== "none" && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{trader.powerRequirements}</Badge>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {selectedTraders.length > 0 && (
                        <div className="border-t pt-3 space-y-2">
                          <Label className="text-sm font-medium">Assign Stall Numbers</Label>
                          <div className="space-y-2 max-h-[150px] overflow-y-auto">
                            {selectedTraders.map(traderId => {
                              const trader = availableTraders.find(t => t.id === traderId);
                              if (!trader) return null;
                              return (
                                <div key={traderId} className="flex items-center gap-3" data-testid={`stall-assignment-${traderId}`}>
                                  <span className="text-sm font-medium min-w-[120px] truncate">{trader.businessName}</span>
                                  <Input
                                    placeholder="Stall number"
                                    value={stallNumbers[traderId] || ''}
                                    onChange={(e) => setStallNumbers(prev => ({ ...prev, [traderId]: e.target.value }))}
                                    className="flex-1"
                                    data-testid={`input-stall-number-${traderId}`}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <DialogFooter>
                        <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
                        <Button 
                          onClick={handleInviteTraders} 
                          disabled={isInviting || selectedTraders.length === 0}
                          data-testid="button-invite-traders"
                        >
                          {isInviting ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Inviting...</>
                          ) : (
                            `Invite ${selectedTraders.length} Trader(s)`
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {invitedTraders.length === 0 ? (
                    <div className="text-center py-8 bg-muted/20 rounded-lg border border-dashed">
                      <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No traders invited yet</p>
                      <p className="text-sm text-muted-foreground">Click "Invite Traders" to add traders to this market</p>
                    </div>
                  ) : (
                    invitedTraders.map(trader => {
                      const invitation = invitations.find(inv => inv.traderId === trader.id);
                      return (
                        <div key={trader.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                              {trader.businessName.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <Link href={`/organiser/traders/${trader.id}`}>
                                <h4 className="font-semibold text-sm text-primary hover:underline cursor-pointer" data-testid={`link-trader-${trader.id}`}>{trader.businessName}</h4>
                              </Link>
                              <p className="text-xs text-muted-foreground">{trader.category} • {trader.contactName}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <Badge 
                                variant="outline" 
                                className={`mb-1 ${
                                  invitation?.status === 'accepted' 
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : invitation?.status === 'declined'
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {invitation?.status === 'accepted' ? 'Accepted' : invitation?.status === 'declined' ? 'Declined' : 'Pending'}
                              </Badge>
                              {invitation?.stallNumber && (
                                <p className="text-xs text-muted-foreground">Stall {invitation.stallNumber}</p>
                              )}
                            </div>
                            <DropdownMenuWrapper />
                          </div>
                        </div>
                      );
                    })
                  )}
                  
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </OrganiserLayout>
  );
}

function DropdownMenuWrapper() {
  return (
    <Button variant="ghost" size="icon">
      <div className="flex gap-1">
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
      </div>
    </Button>
  )
}
