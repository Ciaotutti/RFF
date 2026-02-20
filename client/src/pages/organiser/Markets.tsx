import { useState, useRef } from "react";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Loader2, Pencil, Lock, Unlock, X, Check, Store, ChevronRight, Upload, FileText, Trash2, ExternalLink } from "lucide-react";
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
  documentType: 'market_manual' | 'code_of_conduct';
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

export default function Markets() {
  const [, setLocation] = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [togglingLockId, setTogglingLockId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<MarketCategory>>({});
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
      if (!res.ok) throw new Error("Failed to create market");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      setIsCreateOpen(false);
      toast({ title: "Market Created", description: "New market has been added successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create market.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MarketCategory> }) => {
      const res = await fetch(`/api/market-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update market");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
      setEditingId(null);
      setEditForm({});
      toast({ title: "Market Updated", description: "Market details have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update market.", variant: "destructive" });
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
      if (!res.ok) throw new Error("Failed to update market");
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
    onError: () => {
      setTogglingLockId(null);
      toast({ title: "Error", description: "Failed to update market.", variant: "destructive" });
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
    });
  };

  const startEdit = (market: MarketCategory) => {
    setEditingId(market.id);
    setEditForm({
      name: market.name,
      location: market.location || "",
      description: market.description || "",
      siteContacts: market.siteContacts || "",
    });
  };

  const saveEdit = () => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: editForm });
    }
  };

  const invalidateMarkets = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/market-categories"] });
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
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
            <DialogContent>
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
                className={`group hover:shadow-md transition-all ${editingId !== market.id ? 'cursor-pointer' : ''}`}
                data-testid={`card-market-${market.id}`}
                onClick={() => {
                  if (editingId !== market.id) {
                    setLocation(`/organiser/events?category=${market.id}`);
                  }
                }}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Badge variant="outline" className="mb-2">
                      Market
                    </Badge>
                    {editingId !== market.id && (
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
                    )}
                  </div>

                  {editingId === market.id ? (
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs">Name</Label>
                        <Input
                          value={editForm.name || ""}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          className="mt-1"
                          data-testid="input-edit-name"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Location</Label>
                        <Input
                          value={editForm.location || ""}
                          onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                          className="mt-1"
                          data-testid="input-edit-location"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Description</Label>
                        <Textarea
                          value={editForm.description || ""}
                          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                          rows={2}
                          className="mt-1"
                          data-testid="input-edit-description"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Site Contacts</Label>
                        <Textarea
                          value={editForm.siteContacts || ""}
                          onChange={(e) => setEditForm({ ...editForm, siteContacts: e.target.value })}
                          rows={3}
                          className="mt-1"
                          data-testid="input-edit-contacts"
                        />
                      </div>
                      <div className="border-t pt-3 space-y-2">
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
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          onClick={saveEdit}
                          disabled={updateMutation.isPending}
                          data-testid="button-save-edit"
                        >
                          {updateMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-1" /> Save
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(null);
                            setEditForm({});
                          }}
                          data-testid="button-cancel-edit"
                        >
                          <X className="h-4 w-4 mr-1" /> Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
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
                    </>
                  )}
                </CardHeader>

                {editingId !== market.id && (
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
                    </div>
                    {!market.description && !market.siteContacts && (
                      <p className="text-sm text-muted-foreground italic">No details added yet.</p>
                    )}
                    <div className="flex items-center justify-end text-sm text-primary font-medium mt-3 pt-3 border-t group-hover:underline">
                      View Events <ChevronRight className="h-4 w-4 ml-1" />
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

    </OrganiserLayout>
  );
}
