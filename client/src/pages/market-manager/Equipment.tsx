import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useWriteDisabled } from "@/hooks/useMarketStartGate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, Wrench, CheckCircle2, AlertTriangle, XCircle, Package, Check } from "lucide-react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Equipment, Market, GearRequest } from "@shared/schema";

type GearRequestWithRequester = GearRequest & { requesterName?: string };

const STATUS_OPTIONS = [
  { value: "yes", label: "Yes", icon: CheckCircle2, color: "bg-green-100 text-green-800 border-green-300" },
  { value: "missing", label: "Missing", icon: AlertTriangle, color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  { value: "broken", label: "Broken", icon: XCircle, color: "bg-red-100 text-red-800 border-red-300" },
] as const;

export default function EquipmentPage() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const queryClient = useQueryClient();
  const writeDisabled = useWriteDisabled();
  const [newItemName, setNewItemName] = useState("");
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});
  const [newRequestName, setNewRequestName] = useState("");
  const [newRequestNotes, setNewRequestNotes] = useState("");

  const { data: market } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const categoryId = market?.categoryId;

  const { data: items = [], isLoading } = useQuery<Equipment[]>({
    queryKey: ["/api/categories", categoryId, "equipment"],
    queryFn: async () => {
      const res = await fetch(`/api/categories/${categoryId}/equipment`);
      if (!res.ok) throw new Error("Failed to fetch equipment");
      return res.json();
    },
    enabled: !!categoryId,
  });

  const { data: gearRequests = [] } = useQuery<GearRequestWithRequester[]>({
    queryKey: ["/api/categories", categoryId, "gear-requests"],
    queryFn: async () => {
      const res = await fetch(`/api/categories/${categoryId}/gear-requests`);
      if (!res.ok) throw new Error("Failed to fetch gear requests");
      return res.json();
    },
    enabled: !!categoryId,
  });

  const addMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch(`/api/categories/${categoryId}/equipment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to add equipment");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "equipment"] });
      setNewItemName("");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Equipment> }) => {
      const res = await fetch(`/api/equipment/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update equipment");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "equipment"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/equipment/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete equipment");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "equipment"] });
    },
  });

  const addGearRequestMutation = useMutation({
    mutationFn: async ({ itemName, notes }: { itemName: string; notes?: string }) => {
      const res = await fetch(`/api/categories/${categoryId}/gear-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemName, notes: notes || undefined }),
      });
      if (!res.ok) throw new Error("Failed to submit gear request");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "gear-requests"] });
      setNewRequestName("");
      setNewRequestNotes("");
    },
  });

  const fulfillGearRequestMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/categories/${categoryId}/gear-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "fulfilled" }),
      });
      if (!res.ok) throw new Error("Failed to fulfill gear request");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "gear-requests"] });
    },
  });

  const deleteGearRequestMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/categories/${categoryId}/gear-requests/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete gear request");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories", categoryId, "gear-requests"] });
    },
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItemName.trim()) {
      addMutation.mutate(newItemName.trim());
    }
  };

  const handleStatusChange = (item: Equipment, newStatus: string) => {
    updateMutation.mutate({ id: item.id, data: { status: newStatus } });
  };

  const handleNotesBlur = (item: Equipment) => {
    const newNotes = editingNotes[item.id];
    if (newNotes !== undefined && newNotes !== (item.notes || "")) {
      updateMutation.mutate({ id: item.id, data: { notes: newNotes } });
    }
  };

  const handleNotesChange = (itemId: string, value: string) => {
    setEditingNotes(prev => ({ ...prev, [itemId]: value }));
  };

  const handleAddGearRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRequestName.trim()) {
      addGearRequestMutation.mutate({
        itemName: newRequestName.trim(),
        notes: newRequestNotes.trim() || undefined,
      });
    }
  };

  const formatDate = (dateStr: string | Date | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center p-12" data-testid="loading-equipment">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  const pendingRequests = gearRequests.filter(r => r.status === "pending");
  const fulfilledRequests = gearRequests.filter(r => r.status === "fulfilled");

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Wrench className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-semibold" data-testid="text-equipment-title">Equipment Tracking</h2>
            <p className="text-sm text-muted-foreground">Track the status of shared site equipment</p>
          </div>
        </div>

        <form onSubmit={handleAddItem} className="flex gap-2" data-testid="form-add-equipment">
          <Input
            placeholder="Add new equipment item..."
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="flex-1"
            data-testid="input-equipment-name"
          />
          <Button type="submit" disabled={!newItemName.trim() || addMutation.isPending || writeDisabled} title={writeDisabled ? "Start the market to add equipment" : undefined} data-testid="button-add-equipment">
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </form>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Equipment List</CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <p className="text-center text-muted-foreground py-8" data-testid="text-no-equipment">No equipment items found</p>
            ) : (
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border bg-card"
                    data-testid={`row-equipment-${item.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" data-testid={`text-equipment-name-${item.id}`}>{item.name}</p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {STATUS_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const isActive = item.status === opt.value;
                        return (
                          <Badge
                            key={opt.value}
                            variant="outline"
                            className={`cursor-pointer transition-all text-xs px-2 py-1 ${isActive ? opt.color + " border-2 font-semibold" : "opacity-50 hover:opacity-80"} ${writeDisabled ? "pointer-events-none opacity-40" : ""}`}
                            onClick={() => { if (!writeDisabled) handleStatusChange(item, opt.value); }}
                            title={writeDisabled ? "Start the market to update equipment status" : undefined}
                            data-testid={`button-status-${opt.value}-${item.id}`}
                          >
                            <Icon className="h-3 w-3 mr-1" />
                            {opt.label}
                          </Badge>
                        );
                      })}
                    </div>

                    <Input
                      placeholder="Notes..."
                      value={editingNotes[item.id] ?? item.notes ?? ""}
                      onChange={(e) => handleNotesChange(item.id, e.target.value)}
                      onBlur={() => { if (!writeDisabled) handleNotesBlur(item); }}
                      disabled={writeDisabled}
                      title={writeDisabled ? "Start the market to update equipment notes" : undefined}
                      className="sm:w-48 text-sm"
                      data-testid={`input-notes-${item.id}`}
                    />

                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive flex-shrink-0"
                      onClick={() => deleteMutation.mutate(item.id)}
                      disabled={deleteMutation.isPending || writeDisabled}
                      title={writeDisabled ? "Start the market to delete equipment" : undefined}
                      data-testid={`button-delete-${item.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <CardTitle className="text-base" data-testid="text-gear-requests-title">Gear Requests</CardTitle>
            </div>
            <p className="text-sm text-muted-foreground">Request consumable supplies and replacement items</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddGearRequest} className="space-y-2" data-testid="form-add-gear-request">
              <div className="flex gap-2">
                <Input
                  placeholder="Item name (e.g. Tape refill, New bulbs x3)..."
                  value={newRequestName}
                  onChange={(e) => setNewRequestName(e.target.value)}
                  className="flex-1"
                  data-testid="input-gear-request-name"
                />
                <Button type="submit" disabled={!newRequestName.trim() || addGearRequestMutation.isPending || writeDisabled} title={writeDisabled ? "Start the market to submit a gear request" : undefined} data-testid="button-submit-gear-request">
                  <Plus className="h-4 w-4 mr-1" />
                  Request
                </Button>
              </div>
              <Textarea
                placeholder="Additional notes (optional)..."
                value={newRequestNotes}
                onChange={(e) => setNewRequestNotes(e.target.value)}
                className="text-sm min-h-[60px]"
                data-testid="input-gear-request-notes"
              />
            </form>

            {gearRequests.length === 0 ? (
              <p className="text-center text-muted-foreground py-6" data-testid="text-no-gear-requests">No gear requests yet</p>
            ) : (
              <div className="space-y-4">
                {pendingRequests.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground" data-testid="text-pending-header">Pending ({pendingRequests.length})</h4>
                    {pendingRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border bg-card"
                        data-testid={`row-gear-request-${request.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium" data-testid={`text-gear-request-name-${request.id}`}>{request.itemName}</p>
                          {request.notes && (
                            <p className="text-sm text-muted-foreground mt-0.5" data-testid={`text-gear-request-notes-${request.id}`}>{request.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1" data-testid={`text-gear-request-date-${request.id}`}>
                            {request.requesterName && <span data-testid={`text-gear-request-requester-${request.id}`}>{request.requesterName} · </span>}
                            Requested {formatDate(request.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-green-700 border-green-300 hover:bg-green-50"
                            onClick={() => fulfillGearRequestMutation.mutate(request.id)}
                            disabled={fulfillGearRequestMutation.isPending || writeDisabled}
                            title={writeDisabled ? "Start the market to fulfill requests" : undefined}
                            data-testid={`button-fulfill-${request.id}`}
                          >
                            <Check className="h-3.5 w-3.5 mr-1" />
                            Fulfilled
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive h-8 w-8"
                            onClick={() => deleteGearRequestMutation.mutate(request.id)}
                            disabled={deleteGearRequestMutation.isPending || writeDisabled}
                            title={writeDisabled ? "Start the market to delete requests" : undefined}
                            data-testid={`button-delete-gear-request-${request.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {fulfilledRequests.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground" data-testid="text-fulfilled-header">Fulfilled ({fulfilledRequests.length})</h4>
                    {fulfilledRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border bg-muted/50 opacity-60"
                        data-testid={`row-gear-request-${request.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium line-through" data-testid={`text-gear-request-name-${request.id}`}>{request.itemName}</p>
                          {request.notes && (
                            <p className="text-sm text-muted-foreground mt-0.5 line-through" data-testid={`text-gear-request-notes-${request.id}`}>{request.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1" data-testid={`text-gear-request-date-${request.id}`}>
                            {request.requesterName && <span data-testid={`text-gear-request-requester-${request.id}`}>{request.requesterName} · </span>}
                            Fulfilled {formatDate(request.fulfilledAt)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive h-8 w-8 flex-shrink-0"
                          onClick={() => deleteGearRequestMutation.mutate(request.id)}
                          disabled={deleteGearRequestMutation.isPending || writeDisabled}
                          title={writeDisabled ? "Start the market to delete requests" : undefined}
                          data-testid={`button-delete-gear-request-${request.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
