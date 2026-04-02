import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, Wrench, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Equipment, Market } from "@shared/schema";

const STATUS_OPTIONS = [
  { value: "yes", label: "Yes", icon: CheckCircle2, color: "bg-green-100 text-green-800 border-green-300" },
  { value: "missing", label: "Missing", icon: AlertTriangle, color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  { value: "broken", label: "Broken", icon: XCircle, color: "bg-red-100 text-red-800 border-red-300" },
] as const;

export default function EquipmentPage() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const queryClient = useQueryClient();
  const [newItemName, setNewItemName] = useState("");
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});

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

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center p-12" data-testid="loading-equipment">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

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
          <Button type="submit" disabled={!newItemName.trim() || addMutation.isPending} data-testid="button-add-equipment">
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
                            className={`cursor-pointer transition-all text-xs px-2 py-1 ${isActive ? opt.color + " border-2 font-semibold" : "opacity-50 hover:opacity-80"}`}
                            onClick={() => handleStatusChange(item, opt.value)}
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
                      onBlur={() => handleNotesBlur(item)}
                      className="sm:w-48 text-sm"
                      data-testid={`input-notes-${item.id}`}
                    />

                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive flex-shrink-0"
                      onClick={() => deleteMutation.mutate(item.id)}
                      disabled={deleteMutation.isPending}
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
      </div>
    </MarketManagerLayout>
  );
}
