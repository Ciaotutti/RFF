import { useState, useRef } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Loader2, Pencil, Lock, Unlock, X, Store, ChevronRight, Upload, FileText, Trash2, AlertTriangle, Phone, ChevronDown, Wifi, Droplets, Truck, Layers } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { MarketCategory } from "@shared/schema";

function DocumentUploadButton({
  marketId,
  documentType,
  currentFileName,
  currentFileUrl,
  label,
  onSuccess,
}: {
  marketId: string;
  documentType: 'market_manual' | 'code_of_conduct' | 'floorplan';
  currentFileName: string | null;
  currentFileUrl: string | null;
  label: string;
  onSuccess: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', documentType);

      const res = await fetch(`/api/market-categories/${marketId}/upload-document`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Upload failed');
      }

      toast({ title: "Document Uploaded", description: `${label} has been uploaded successfully.` });
      onSuccess();
    } catch (error: any) {
      toast({ title: "Upload Failed", description: error.message || "Failed to upload document.", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/market-categories/${marketId}/document/${documentType}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      toast({ title: "Document Removed", description: `${label} has been removed.` });
      onSuccess();
    } catch {
      toast({ title: "Error", description: "Failed to remove document.", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
      <Label className="text-xs">{label}</Label>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUpload(file);
        }}
      />
      {currentFileName && currentFileUrl ? (
        currentFileUrl.startsWith('/objects/') ? (
        <div className="flex items-center gap-2 bg-muted/50 rounded-md p-2">
          <FileText className="h-4 w-4 text-primary shrink-0" />
          <a
            href={currentFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary hover:underline truncate flex-1"
            onClick={(e) => e.stopPropagation()}
            data-testid={`link-view-${documentType}-${marketId}`}
          >
            {currentFileName}
          </a>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            data-testid={`button-replace-${documentType}-${marketId}`}
          >
            {isUploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-destructive hover:text-destructive/90 shrink-0"
            onClick={handleDelete}
            disabled={isDeleting}
            data-testid={`button-delete-${documentType}-${marketId}`}
          >
            {isDeleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
          </Button>
        </div>
        ) : (
        <div className="flex items-center gap-2 bg-destructive/10 rounded-md p-2">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
          <span className="text-xs text-destructive flex-1" data-testid={`text-reupload-${documentType}-${marketId}`}>
            This document needs to be re-uploaded
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            data-testid={`button-replace-${documentType}-${marketId}`}
          >
            {isUploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
          </Button>
        </div>
        )
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="w-full border-dashed text-xs"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          data-testid={`button-upload-${documentType}-${marketId}`}
        >
          {isUploading ? (
            <Loader2 className="h-3 w-3 animate-spin mr-1" />
          ) : (
            <Upload className="h-3 w-3 mr-1" />
          )}
          Upload {label}
        </Button>
      )}
    </div>
  );
}


const DEFAULT_KEY_LOCATIONS = [
  { name: "First Aid Station", location: "" },
  { name: "Fire Assembly Point", location: "" },
  { name: "Fire Extinguishers", location: "" },
  { name: "Defibrillator (AED)", location: "" },
  { name: "Emergency Exit A", location: "" },
  { name: "Emergency Exit B", location: "" },
];

const DEFAULT_QUICK_REFERENCE = {
  assemblyPoint: "",
  evacuationSignal: "3 long blasts on air horn",
  allClearSignal: "1 long blast on air horn",
};

function EmergencyContactsSection({
  emergencyContacts,
  keyLocations,
  quickReference,
  onChangeContacts,
  onChangeLocations,
  onChangeQuickRef,
  defaultOpen = false,
}: {
  emergencyContacts: { name: string; role: string; phone: string }[];
  keyLocations: { name: string; location: string }[];
  quickReference: { assemblyPoint: string; evacuationSignal: string; allClearSignal: string };
  onChangeContacts: (contacts: { name: string; role: string; phone: string }[]) => void;
  onChangeLocations: (locations: { name: string; location: string }[]) => void;
  onChangeQuickRef: (ref: { assemblyPoint: string; evacuationSignal: string; allClearSignal: string }) => void;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const updateContact = (index: number, field: string, value: string) => {
    const updated = [...emergencyContacts];
    updated[index] = { ...updated[index], [field]: value };
    onChangeContacts(updated);
  };

  const updateLocation = (index: number, field: string, value: string) => {
    const updated = [...keyLocations];
    updated[index] = { ...updated[index], [field]: value };
    onChangeLocations(updated);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between" data-testid="button-toggle-emergency">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Emergency Contact Information
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 pt-4">
        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Phone className="h-3.5 w-3.5" /> Emergency Contacts
          </Label>
          {emergencyContacts.map((contact, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2">
              <Input
                placeholder="Name"
                value={contact.name}
                onChange={(e) => updateContact(i, "name", e.target.value)}
                className="text-sm"
                data-testid={`input-emergency-contact-name-${i}`}
              />
              <Input
                placeholder="Role"
                value={contact.role}
                onChange={(e) => updateContact(i, "role", e.target.value)}
                className="text-sm"
                data-testid={`input-emergency-contact-role-${i}`}
              />
              <Input
                placeholder="Phone"
                value={contact.phone}
                onChange={(e) => updateContact(i, "phone", e.target.value)}
                className="text-sm"
                data-testid={`input-emergency-contact-phone-${i}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const updated = emergencyContacts.filter((_, idx) => idx !== i);
                  onChangeContacts(updated);
                }}
                className="text-muted-foreground hover:text-destructive"
                data-testid={`button-remove-emergency-contact-${i}`}
              >
                ✕
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChangeContacts([...emergencyContacts, { name: "", role: "", phone: "" }])}
            data-testid="button-add-emergency-contact"
          >
            + Add Contact
          </Button>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5" /> Key Locations
          </Label>
          {keyLocations.map((loc, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                placeholder="Name"
                value={loc.name}
                onChange={(e) => updateLocation(i, "name", e.target.value)}
                className="text-sm"
                data-testid={`input-key-location-name-${i}`}
              />
              <Input
                placeholder="Location details"
                value={loc.location}
                onChange={(e) => updateLocation(i, "location", e.target.value)}
                className="text-sm"
                data-testid={`input-key-location-value-${i}`}
              />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium">Quick Reference</Label>
          <div className="space-y-2">
            <div>
              <Label className="text-xs text-muted-foreground">Assembly Point</Label>
              <Input
                placeholder="e.g. Car Park A - North Corner"
                value={quickReference.assemblyPoint}
                onChange={(e) => onChangeQuickRef({ ...quickReference, assemblyPoint: e.target.value })}
                className="text-sm mt-1"
                data-testid="input-quick-ref-assembly"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Evacuation Signal</Label>
              <Input
                placeholder="e.g. 3 long blasts on air horn"
                value={quickReference.evacuationSignal}
                onChange={(e) => onChangeQuickRef({ ...quickReference, evacuationSignal: e.target.value })}
                className="text-sm mt-1"
                data-testid="input-quick-ref-evacuation"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">All-Clear Signal</Label>
              <Input
                placeholder="e.g. 1 long blast on air horn"
                value={quickReference.allClearSignal}
                onChange={(e) => onChangeQuickRef({ ...quickReference, allClearSignal: e.target.value })}
                className="text-sm mt-1"
                data-testid="input-quick-ref-allclear"
              />
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

type VenueFields = {
  wifiName: string;
  wifiPassword: string;
  wasteFacilities: string;
  waterFacilities: string;
  loadingBays: string;
};

const EMPTY_VENUE_FIELDS: VenueFields = {
  wifiName: "",
  wifiPassword: "",
  wasteFacilities: "",
  waterFacilities: "",
  loadingBays: "",
};

function VenueFieldsSection({
  values,
  onChange,
  defaultOpen = false,
}: {
  values: VenueFields;
  onChange: (v: VenueFields) => void;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between" data-testid="button-toggle-venue">
          <span className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-muted-foreground" />
            Venue Info (inherited by every event)
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 pt-4">
        <p className="text-xs text-muted-foreground">
          These details apply to every event under this market. Individual events can still override them when needed.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-sm flex items-center gap-1"><Wifi className="h-3 w-3" /> Wi-Fi Name</Label>
            <Input
              value={values.wifiName}
              onChange={(e) => onChange({ ...values, wifiName: e.target.value })}
              placeholder="Network name"
              data-testid="input-venue-wifi-name"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-sm">Wi-Fi Password</Label>
            <Input
              value={values.wifiPassword}
              onChange={(e) => onChange({ ...values, wifiPassword: e.target.value })}
              placeholder="Stored encrypted"
              data-testid="input-venue-wifi-password"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-sm flex items-center gap-1"><Droplets className="h-3 w-3" /> Waste Facilities</Label>
          <Textarea
            rows={2}
            value={values.wasteFacilities}
            onChange={(e) => onChange({ ...values, wasteFacilities: e.target.value })}
            placeholder="Bins, collection times, recycling notes..."
            data-testid="input-venue-waste"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-sm flex items-center gap-1"><Droplets className="h-3 w-3" /> Water Facilities</Label>
          <Textarea
            rows={2}
            value={values.waterFacilities}
            onChange={(e) => onChange({ ...values, waterFacilities: e.target.value })}
            placeholder="Tap locations, potable supply, hose access..."
            data-testid="input-venue-water"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-sm flex items-center gap-1"><Truck className="h-3 w-3" /> Loading Bays</Label>
          <Textarea
            rows={2}
            value={values.loadingBays}
            onChange={(e) => onChange({ ...values, loadingBays: e.target.value })}
            placeholder="Loading bay locations, access times, vehicle restrictions..."
            data-testid="input-venue-loading"
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default function Markets() {
  const [, setLocation] = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMarket, setEditingMarket] = useState<MarketCategory | null>(null);
  const [togglingLockId, setTogglingLockId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<MarketCategory>>({});
  const [editVenueBaseline, setEditVenueBaseline] = useState<VenueFields>({ ...EMPTY_VENUE_FIELDS });
  const [overridePrompt, setOverridePrompt] = useState<{
    categoryId: string;
    categoryName: string;
    changedFields: (keyof VenueFields)[];
    overridesByField: Record<string, { id: string; name: string; date: string; endDate: string | null; isPast: boolean; overrideValue: string }[]>;
    selectedMarketIds: Set<string>;
    newValues: VenueFields;
  } | null>(null);
  const [createEmergencyContacts, setCreateEmergencyContacts] = useState<Array<{ name: string; role: string; phone: string }>>([]);
  const [createKeyLocations, setCreateKeyLocations] = useState(DEFAULT_KEY_LOCATIONS.map(l => ({ ...l })));
  const [createQuickReference, setCreateQuickReference] = useState({ ...DEFAULT_QUICK_REFERENCE });
  const [createVenueFields, setCreateVenueFields] = useState<VenueFields>({ ...EMPTY_VENUE_FIELDS });
  const [createHideFromMatrix, setCreateHideFromMatrix] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: markets = [], isLoading } = useQuery<MarketCategory[]>({
    queryKey: ["/api/market-categories"],
    queryFn: async () => {
      const res = await fetch("/api/market-categories");
      if (!res.ok) throw new Error("Failed to fetch markets");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<MarketCategory>) => {
      const res = await fetch("/api/market-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to create market");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      setIsCreateOpen(false);
      setCreateEmergencyContacts([]);
      setCreateKeyLocations(DEFAULT_KEY_LOCATIONS.map(l => ({ ...l })));
      setCreateQuickReference({ ...DEFAULT_QUICK_REFERENCE });
      setCreateVenueFields({ ...EMPTY_VENUE_FIELDS });
      setCreateHideFromMatrix(false);
      toast({ title: "Market Created", description: "New market has been added successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MarketCategory> }) => {
      const res = await fetch(`/api/market-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, "Failed to update market");
      return res.json();
    },
    onSuccess: async (savedCategory: MarketCategory) => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      const newValues: VenueFields = {
        wifiName: (editForm.wifiName as string) || "",
        wifiPassword: (editForm.wifiPassword as string) || "",
        wasteFacilities: (editForm.wasteFacilities as string) || "",
        waterFacilities: (editForm.waterFacilities as string) || "",
        loadingBays: (editForm.loadingBays as string) || "",
      };
      const changedFields = (Object.keys(EMPTY_VENUE_FIELDS) as (keyof VenueFields)[])
        .filter(f => newValues[f] !== editVenueBaseline[f]);

      setEditingMarket(null);
      setEditForm({});

      if (changedFields.length === 0) {
        toast({ title: "Market Updated", description: "Market details have been updated." });
        return;
      }

      try {
        const res = await fetch(`/api/market-categories/${savedCategory.id}/venue-overrides?fields=${changedFields.join(",")}`);
        if (!res.ok) throw new Error("failed to fetch overrides");
        const data = await res.json() as { overridesByField: Record<string, { id: string; name: string; date: string; endDate: string | null; isPast: boolean; overrideValue: string }[]> };
        const totalOverrides = changedFields.reduce((acc, f) => acc + (data.overridesByField[f]?.length || 0), 0);
        if (totalOverrides === 0) {
          toast({ title: "Market Updated", description: "No events override these venue fields — they all inherit your changes." });
          return;
        }
        const upcomingIds = new Set<string>();
        for (const f of changedFields) {
          for (const ev of (data.overridesByField[f] || [])) {
            if (!ev.isPast) upcomingIds.add(ev.id);
          }
        }
        setOverridePrompt({
          categoryId: savedCategory.id,
          categoryName: savedCategory.name,
          changedFields,
          overridesByField: data.overridesByField,
          selectedMarketIds: upcomingIds,
          newValues,
        });
      } catch {
        toast({ title: "Market Updated", description: "Market details have been updated, but we couldn't check for event overrides." });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const clearOverridesMutation = useMutation({
    mutationFn: async ({ categoryId, fields, marketIds }: { categoryId: string; fields: string[]; marketIds: string[] }) => {
      const res = await fetch(`/api/market-categories/${categoryId}/clear-venue-overrides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields, marketIds }),
      });
      await throwIfFetchFailed(res, "Failed to apply venue values");
      return res.json() as Promise<{ updatedCount: number; updatedMarketIds: string[] }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/markets"] });
      toast({
        title: "Venue values applied",
        description: `${data.updatedCount} event(s) now inherit the venue defaults.`,
      });
      setOverridePrompt(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleLockMutation = useMutation({
    mutationFn: async ({ id, locked }: { id: string; locked: boolean }) => {
      setTogglingLockId(id);
      const res = await fetch(`/api/market-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locked }),
      });
      await throwIfFetchFailed(res, "Failed to update market");
      return res.json();
    },
    onSuccess: (_, { locked }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      setTogglingLockId(null);
      toast({ 
        title: locked ? "Market Locked" : "Market Unlocked", 
        description: locked 
          ? "No new events can be created for this market." 
          : "Events can now be created for this market."
      });
    },
    onError: (error: Error) => {
      setTogglingLockId(null);
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    createMutation.mutate({
      name: formData.get("name") as string,
      location: formData.get("location") as string,
      description: formData.get("description") as string,
      siteContacts: formData.get("siteContacts") as string,
      emergencyContacts: createEmergencyContacts,
      keyLocations: createKeyLocations,
      quickReference: createQuickReference,
      wifiName: createVenueFields.wifiName || null,
      wifiPassword: createVenueFields.wifiPassword || null,
      wasteFacilities: createVenueFields.wasteFacilities || null,
      waterFacilities: createVenueFields.waterFacilities || null,
      loadingBays: createVenueFields.loadingBays || null,
      hideFromTraderMatrixByDefault: createHideFromMatrix,
    } as Partial<MarketCategory>);
  };

  const startEdit = (market: MarketCategory) => {
    setEditingMarket(market);
    setEditVenueBaseline({
      wifiName: market.wifiName || "",
      wifiPassword: market.wifiPassword || "",
      wasteFacilities: market.wasteFacilities || "",
      waterFacilities: market.waterFacilities || "",
      loadingBays: market.loadingBays || "",
    });
    setEditForm({
      name: market.name,
      location: market.location || "",
      description: market.description || "",
      siteContacts: market.siteContacts || "",
      emergencyContacts: market.emergencyContacts || [],
      keyLocations: market.keyLocations || DEFAULT_KEY_LOCATIONS.map(l => ({ ...l })),
      quickReference: market.quickReference || { ...DEFAULT_QUICK_REFERENCE },
      wifiName: market.wifiName || "",
      wifiPassword: market.wifiPassword || "",
      wasteFacilities: market.wasteFacilities || "",
      waterFacilities: market.waterFacilities || "",
      loadingBays: market.loadingBays || "",
      hideFromTraderMatrixByDefault: !!market.hideFromTraderMatrixByDefault,
    });
  };

  const saveEdit = () => {
    if (editingMarket) {
      updateMutation.mutate({ id: editingMarket.id, data: editForm });
    }
  };

  const invalidateMarkets = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
            <h1 className="text-3xl font-serif font-bold text-foreground">Markets</h1>
            <p className="text-muted-foreground mt-1">
              Manage your market brands and venues. These are used when creating events.
            </p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-sm" data-testid="button-add-market">
                <Plus className="mr-2 h-4 w-4" /> Add Market
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Market</DialogTitle>
                <DialogDescription>
                  Create a new market brand or venue that can be used for events.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Market Name</Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="e.g. Canopy Market"
                    required
                    data-testid="input-market-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    name="location"
                    placeholder="e.g. Kings Cross, London"
                    data-testid="input-market-location"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    placeholder="Brief description of the market..."
                    rows={2}
                    data-testid="input-market-description"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="siteContacts">Site Contacts</Label>
                  <Textarea
                    id="siteContacts"
                    name="siteContacts"
                    placeholder="e.g. Site Manager: John Smith - 07xxx&#10;Security: Jane Doe - 07xxx"
                    rows={3}
                    data-testid="input-market-contacts"
                  />
                </div>
                <EmergencyContactsSection
                  emergencyContacts={createEmergencyContacts}
                  keyLocations={createKeyLocations}
                  quickReference={createQuickReference}
                  onChangeContacts={setCreateEmergencyContacts}
                  onChangeLocations={setCreateKeyLocations}
                  onChangeQuickRef={setCreateQuickReference}
                />
                <VenueFieldsSection
                  values={createVenueFields}
                  onChange={setCreateVenueFields}
                />
                <div className="flex items-start justify-between gap-4 rounded-md border p-3">
                  <div className="space-y-1">
                    <Label htmlFor="create-hide-from-matrix" className="text-sm font-medium">
                      Hide from trader matrix by default
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Traders who only belong to this category will be hidden from the trader matrix unless this category is selected in the filter.
                    </p>
                  </div>
                  <Switch
                    id="create-hide-from-matrix"
                    checked={createHideFromMatrix}
                    onCheckedChange={setCreateHideFromMatrix}
                    data-testid="switch-create-hide-from-trader-matrix"
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-market">
                    {createMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...
                      </>
                    ) : (
                      "Create Market"
                    )}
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
        ) : markets.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Store className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No markets yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Add your first market brand to get started.
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> Add Market
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {markets.map((market) => (
              <Card
                key={market.id}
                className="group hover:shadow-md transition-all cursor-pointer border-l-4 border-primary/20"
                data-testid={`card-market-${market.id}`}
                onClick={() => {
                  setLocation(`/organiser/events?category=${market.id}`);
                }}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Badge variant="outline" className="mb-2">
                      Market
                    </Badge>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(market);
                        }}
                        data-testid={`button-edit-market-${market.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={`h-8 w-8 ${market.locked ? 'text-amber-600 hover:text-amber-700' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLockMutation.mutate({ id: market.id, locked: !market.locked });
                        }}
                        disabled={togglingLockId === market.id}
                        title={market.locked ? "Unlock market" : "Lock market"}
                        data-testid={`button-lock-market-${market.id}`}
                      >
                        {togglingLockId === market.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : market.locked ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <Unlock className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl group-hover:text-primary transition-colors">
                      {market.name}
                    </CardTitle>
                    {market.locked && (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                        <Lock className="h-3 w-3 mr-1" />
                        Locked
                      </Badge>
                    )}
                  </div>
                  {market.location && (
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" /> {market.location}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent>
                  {market.description && (
                    <p className="text-sm text-muted-foreground mb-3">{market.description}</p>
                  )}
                  {market.siteContacts && (
                    <div className="bg-muted/50 rounded-md p-3 mb-3">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Site Contacts</p>
                      <p className="text-sm whitespace-pre-line">{market.siteContacts}</p>
                    </div>
                  )}
                  <div className="space-y-2 mb-3" onClick={(e) => e.stopPropagation()}>
                    <p className="text-xs font-medium text-muted-foreground">Market Documents</p>
                    <DocumentUploadButton
                      marketId={market.id}
                      documentType="market_manual"
                      currentFileName={market.marketManualFileName}
                      currentFileUrl={market.marketManualUrl}
                      label="Market Manual"
                      onSuccess={invalidateMarkets}
                    />
                    <DocumentUploadButton
                      marketId={market.id}
                      documentType="code_of_conduct"
                      currentFileName={market.codeOfConductFileName}
                      currentFileUrl={market.codeOfConductUrl}
                      label="Code of Conduct"
                      onSuccess={invalidateMarkets}
                    />
                    <DocumentUploadButton
                      marketId={market.id}
                      documentType="floorplan"
                      currentFileName={market.floorplanFileName}
                      currentFileUrl={market.floorplanUrl}
                      label="Floorplan"
                      onSuccess={invalidateMarkets}
                    />
                  </div>
                  {!market.description && !market.siteContacts && (
                    <p className="text-sm text-muted-foreground italic">No details added yet.</p>
                  )}
                  <div className="flex items-center justify-end text-sm text-primary font-medium mt-3 pt-3 border-t group-hover:underline">
                    View Events <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!editingMarket} onOpenChange={(open) => { if (!open) { setEditingMarket(null); setEditForm({}); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Market</DialogTitle>
            <DialogDescription>
              Update the details for {editingMarket?.name || "this market"}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Market Name</Label>
              <Input
                id="edit-name"
                value={editForm.name || ""}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                data-testid="input-edit-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-location">Location</Label>
              <Input
                id="edit-location"
                value={editForm.location || ""}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                data-testid="input-edit-location"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description || ""}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                rows={3}
                data-testid="input-edit-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contacts">Site Contacts</Label>
              <Textarea
                id="edit-contacts"
                value={editForm.siteContacts || ""}
                onChange={(e) => setEditForm({ ...editForm, siteContacts: e.target.value })}
                rows={3}
                data-testid="input-edit-contacts"
              />
            </div>
            <EmergencyContactsSection
              emergencyContacts={(editForm.emergencyContacts as any) || []}
              keyLocations={(editForm.keyLocations as any) || DEFAULT_KEY_LOCATIONS}
              quickReference={(editForm.quickReference as any) || DEFAULT_QUICK_REFERENCE}
              onChangeContacts={(contacts) => setEditForm({ ...editForm, emergencyContacts: contacts })}
              onChangeLocations={(locations) => setEditForm({ ...editForm, keyLocations: locations })}
              onChangeQuickRef={(ref) => setEditForm({ ...editForm, quickReference: ref })}
              defaultOpen
            />
            <VenueFieldsSection
              values={{
                wifiName: (editForm.wifiName as string) || "",
                wifiPassword: (editForm.wifiPassword as string) || "",
                wasteFacilities: (editForm.wasteFacilities as string) || "",
                waterFacilities: (editForm.waterFacilities as string) || "",
                loadingBays: (editForm.loadingBays as string) || "",
              }}
              onChange={(v) => setEditForm({ ...editForm, ...v })}
              defaultOpen
            />
            <div className="flex items-start justify-between gap-4 rounded-md border p-3">
              <div className="space-y-1">
                <Label htmlFor="edit-hide-from-matrix" className="text-sm font-medium">
                  Hide from trader matrix by default
                </Label>
                <p className="text-xs text-muted-foreground">
                  Traders who only belong to this category will be hidden from the trader matrix unless this category is selected in the filter.
                </p>
              </div>
              <Switch
                id="edit-hide-from-matrix"
                checked={!!editForm.hideFromTraderMatrixByDefault}
                onCheckedChange={(checked) => setEditForm({ ...editForm, hideFromTraderMatrixByDefault: checked })}
                data-testid="switch-hide-from-trader-matrix"
              />
            </div>
            {editingMarket && (
              <div className="border-t pt-4 space-y-2">
                <Label className="text-sm font-medium">Market Documents</Label>
                <DocumentUploadButton
                  marketId={editingMarket.id}
                  documentType="market_manual"
                  currentFileName={editingMarket.marketManualFileName}
                  currentFileUrl={editingMarket.marketManualUrl}
                  label="Market Manual"
                  onSuccess={invalidateMarkets}
                />
                <DocumentUploadButton
                  marketId={editingMarket.id}
                  documentType="code_of_conduct"
                  currentFileName={editingMarket.codeOfConductFileName}
                  currentFileUrl={editingMarket.codeOfConductUrl}
                  label="Code of Conduct"
                  onSuccess={invalidateMarkets}
                />
                <DocumentUploadButton
                  marketId={editingMarket.id}
                  documentType="floorplan"
                  currentFileName={editingMarket.floorplanFileName}
                  currentFileUrl={editingMarket.floorplanUrl}
                  label="Floorplan"
                  onSuccess={invalidateMarkets}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => { setEditingMarket(null); setEditForm({}); }}
              data-testid="button-cancel-edit"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={saveEdit}
              disabled={updateMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!overridePrompt} onOpenChange={(open) => { if (!open) setOverridePrompt(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-venue-overrides">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Apply venue changes to events?
            </DialogTitle>
            <DialogDescription>
              Some events under "{overridePrompt?.categoryName}" have their own values for the venue fields you just changed. Pick which events should fall back to the new venue defaults — anything you leave unchecked keeps its current override.
            </DialogDescription>
          </DialogHeader>

          {overridePrompt && (() => {
            const allOverridingIds = new Set<string>();
            for (const f of overridePrompt.changedFields) {
              for (const ev of (overridePrompt.overridesByField[f] || [])) {
                allOverridingIds.add(ev.id);
              }
            }
            const allIdsArr = Array.from(allOverridingIds);
            const allChecked = allIdsArr.length > 0 && allIdsArr.every(id => overridePrompt.selectedMarketIds.has(id));
            const noneChecked = allIdsArr.every(id => !overridePrompt.selectedMarketIds.has(id));
            const fieldLabels: Record<keyof VenueFields, string> = {
              wifiName: "Wi-Fi Name",
              wifiPassword: "Wi-Fi Password",
              wasteFacilities: "Waste Facilities",
              waterFacilities: "Water Facilities",
              loadingBays: "Loading Bays",
            };

            const toggle = (id: string) => {
              const next = new Set(overridePrompt.selectedMarketIds);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              setOverridePrompt({ ...overridePrompt, selectedMarketIds: next });
            };
            const setAll = (on: boolean) => {
              setOverridePrompt({
                ...overridePrompt,
                selectedMarketIds: on ? new Set(allIdsArr) : new Set(),
              });
            };

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-md border bg-muted/50 p-3">
                  <span className="text-sm font-medium">{allIdsArr.length} event(s) override these fields</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAll(true)}
                      disabled={allChecked}
                      data-testid="button-select-all-overrides"
                    >
                      Select all
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAll(false)}
                      disabled={noneChecked}
                      data-testid="button-clear-all-overrides"
                    >
                      Clear all
                    </Button>
                  </div>
                </div>

                {overridePrompt.changedFields.map((field) => {
                  const events = overridePrompt.overridesByField[field] || [];
                  if (events.length === 0) return null;
                  const newDisplay = field === "wifiPassword"
                    ? (overridePrompt.newValues[field] ? "••••••" : "(empty)")
                    : (overridePrompt.newValues[field] || "(empty)");
                  return (
                    <div key={field} className="space-y-2">
                      <div>
                        <Label className="text-sm font-semibold">{fieldLabels[field]}</Label>
                        <p className="text-xs text-muted-foreground">
                          New venue value: <span className="font-medium text-foreground">{newDisplay}</span>
                        </p>
                      </div>
                      <div className="border rounded-md divide-y">
                        {events.map((ev) => {
                          const checked = overridePrompt.selectedMarketIds.has(ev.id);
                          const overrideDisplay = field === "wifiPassword" ? "••••••" : ev.overrideValue;
                          return (
                            <label
                              key={`${field}-${ev.id}`}
                              className="flex items-start gap-3 p-3 hover-elevate cursor-pointer"
                              data-testid={`row-override-${field}-${ev.id}`}
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggle(ev.id)}
                                className="mt-0.5"
                                data-testid={`checkbox-override-${field}-${ev.id}`}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-medium">{ev.name}</span>
                                  <Badge variant={ev.isPast ? "outline" : "secondary"} className="text-xs">
                                    {ev.date}{ev.endDate && ev.endDate !== ev.date ? ` – ${ev.endDate}` : ""}
                                  </Badge>
                                  {ev.isPast && <span className="text-xs text-muted-foreground">past</span>}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 break-words">
                                  Current override: <span className="font-mono">{overrideDisplay}</span>
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <p className="text-xs text-muted-foreground">
                  Selected events will have their override removed for these fields and will inherit the new venue values. Other fields and unselected events keep their existing values.
                </p>
              </div>
            );
          })()}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOverridePrompt(null)}
              data-testid="button-skip-overrides"
            >
              Keep all overrides
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!overridePrompt) return;
                clearOverridesMutation.mutate({
                  categoryId: overridePrompt.categoryId,
                  fields: overridePrompt.changedFields,
                  marketIds: Array.from(overridePrompt.selectedMarketIds),
                });
              }}
              disabled={!overridePrompt || overridePrompt.selectedMarketIds.size === 0 || clearOverridesMutation.isPending}
              data-testid="button-apply-overrides"
            >
              {clearOverridesMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Applying...</>
              ) : (
                `Apply to ${overridePrompt?.selectedMarketIds.size ?? 0} event(s)`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </OrganiserLayout>
  );
}
