import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, ArrowUp, ArrowDown, Pencil, Archive, RotateCcw, Loader2 } from "lucide-react";
import type { DocumentTypeDefinition } from "@shared/schema";

interface FormState {
  key: string;
  label: string;
  description: string;
  expiryRequired: boolean;
  active: boolean;
}

const emptyForm: FormState = {
  key: "",
  label: "",
  description: "",
  expiryRequired: true,
  active: true,
};

export default function OrganiserDocumentTypes() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [confirmArchive, setConfirmArchive] = useState<DocumentTypeDefinition | null>(null);

  const { data: types = [], isLoading } = useQuery<DocumentTypeDefinition[]>({
    queryKey: ['/api/document-types/all'],
    queryFn: async () => {
      const res = await fetch('/api/document-types/all');
      if (!res.ok) throw new Error('Failed to fetch document types');
      return res.json();
    },
  });

  const sorted = [...types].sort((a, b) => a.sortOrder - b.sortOrder);
  const active = sorted.filter(t => t.active);
  const archived = sorted.filter(t => !t.active);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/document-types/all'] });
    queryClient.invalidateQueries({ queryKey: ['/api/document-types'] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: FormState) => {
      const res = await fetch('/api/document-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create');
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Document type created' });
      invalidate();
      setDialogOpen(false);
      setForm(emptyForm);
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<FormState> }) => {
      const res = await fetch(`/api/document-types/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update');
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Document type updated' });
      invalidate();
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const archiveMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'archive' | 'restore' }) => {
      const res = await fetch(`/api/document-types/${id}/${action}`, { method: 'POST' });
      if (!res.ok) throw new Error(`Failed to ${action}`);
      return res.json();
    },
    onSuccess: (_, vars) => {
      toast({ title: vars.action === 'archive' ? 'Archived' : 'Restored' });
      invalidate();
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const reorderMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await fetch('/api/document-types/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error('Failed to reorder');
      return res.json();
    },
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  });

  const move = (idx: number, dir: -1 | 1) => {
    const newOrder = [...active];
    const target = idx + dir;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[idx], newOrder[target]] = [newOrder[target], newOrder[idx]];
    reorderMutation.mutate(newOrder.map(t => t.id));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (t: DocumentTypeDefinition) => {
    setEditingId(t.id);
    setForm({
      key: t.key,
      label: t.label,
      description: t.description,
      expiryRequired: t.expiryRequired,
      active: t.active,
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!form.label.trim()) {
      toast({ title: 'Label is required', variant: 'destructive' });
      return;
    }
    if (editingId) {
      const { key, ...rest } = form;
      updateMutation.mutate({ id: editingId, payload: rest });
    } else {
      const key = form.key.trim() || form.label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      if (!/^[a-z0-9_]+$/.test(key)) {
        toast({ title: 'Invalid key', description: 'Use lowercase letters, numbers and underscores only.', variant: 'destructive' });
        return;
      }
      createMutation.mutate({ ...form, key });
    }
  };

  return (
    <OrganiserLayout>
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Document Types</h1>
            <p className="text-sm text-muted-foreground">Manage the global compliance document catalogue traders see when uploading.</p>
          </div>
          <Button onClick={openCreate} data-testid="button-add-document-type">
            <Plus className="h-4 w-4 mr-2" /> Add Document Type
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Active ({active.length})</CardTitle>
                <CardDescription>Active types appear in the trader upload list. Use the arrows to change order.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {active.length === 0 && (
                  <p className="text-sm text-muted-foreground">No active document types.</p>
                )}
                {active.map((t, idx) => (
                  <div key={t.id} className="flex items-start justify-between gap-3 border rounded-lg p-3" data-testid={`row-doc-type-${t.key}`}>
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="flex flex-col gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={idx === 0 || reorderMutation.isPending} onClick={() => move(idx, -1)} data-testid={`button-move-up-${t.key}`}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={idx === active.length - 1 || reorderMutation.isPending} onClick={() => move(idx, 1)} data-testid={`button-move-down-${t.key}`}>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium" data-testid={`text-label-${t.key}`}>{t.label}</span>
                          <Badge variant="outline" className="text-xs">{t.key}</Badge>
                          {t.expiryRequired && <Badge variant="secondary" className="text-xs">Expiry required</Badge>}
                        </div>
                        {t.description && (
                          <p className="text-sm text-muted-foreground mt-1 break-words" data-testid={`text-description-${t.key}`}>{t.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => openEdit(t)} data-testid={`button-edit-${t.key}`}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setConfirmArchive(t)} disabled={archiveMutation.isPending} data-testid={`button-archive-${t.key}`}>
                        <Archive className="h-3.5 w-3.5 mr-1" /> Archive
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {archived.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Archived ({archived.length})</CardTitle>
                  <CardDescription>Archived types are hidden from new uploads but historical documents remain visible on trader profiles.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {archived.map((t) => (
                    <div key={t.id} className="flex items-start justify-between gap-3 border rounded-lg p-3 opacity-70" data-testid={`row-archived-${t.key}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{t.label}</span>
                          <Badge variant="outline" className="text-xs">{t.key}</Badge>
                        </div>
                        {t.description && <p className="text-sm text-muted-foreground mt-1 break-words">{t.description}</p>}
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => openEdit(t)} data-testid={`button-edit-archived-${t.key}`}>
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => archiveMutation.mutate({ id: t.id, action: 'restore' })} disabled={archiveMutation.isPending} data-testid={`button-restore-${t.key}`}>
                          <RotateCcw className="h-3.5 w-3.5 mr-1" /> Restore
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit Document Type' : 'New Document Type'}</DialogTitle>
              <DialogDescription>
                {editingId ? 'Update the label, description or settings. The key cannot be changed.' : 'Create a new compliance document type. The key is used internally and cannot be changed later.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="dt-label">Label</Label>
                <Input id="dt-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="e.g. Public Liability Insurance" data-testid="input-label" />
              </div>
              {!editingId && (
                <div>
                  <Label htmlFor="dt-key">Key (optional)</Label>
                  <Input id="dt-key" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="auto-generated from label if empty" data-testid="input-key" />
                  <p className="text-xs text-muted-foreground mt-1">Lowercase letters, numbers and underscores only.</p>
                </div>
              )}
              <div>
                <Label htmlFor="dt-description">Description</Label>
                <Textarea id="dt-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief explanation shown to traders" rows={3} data-testid="input-description" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="dt-expiry">Expiry date required</Label>
                  <p className="text-xs text-muted-foreground">Traders must provide an expiry date when uploading.</p>
                </div>
                <Switch id="dt-expiry" checked={form.expiryRequired} onCheckedChange={(v) => setForm({ ...form, expiryRequired: v })} data-testid="switch-expiry-required" />
              </div>
              {editingId && (
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="dt-active">Active</Label>
                    <p className="text-xs text-muted-foreground">Inactive types are hidden from new uploads.</p>
                  </div>
                  <Switch id="dt-active" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} data-testid="switch-active" />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel">Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save">
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingId ? 'Save Changes' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!confirmArchive} onOpenChange={(o) => !o && setConfirmArchive(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Archive "{confirmArchive?.label}"?</AlertDialogTitle>
              <AlertDialogDescription>
                This document type will be hidden from new uploads. Existing trader documents already uploaded against this type will remain visible as historical records and can still be viewed and reviewed. You can restore the type later from the Archived section.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-confirm-archive-cancel">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (confirmArchive) archiveMutation.mutate({ id: confirmArchive.id, action: 'archive' });
                  setConfirmArchive(null);
                }}
                data-testid="button-confirm-archive"
              >
                Archive
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </OrganiserLayout>
  );
}
