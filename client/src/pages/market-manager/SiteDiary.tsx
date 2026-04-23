import { useState, useRef } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useWriteDisabled } from "@/hooks/useMarketStartGate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { isNativePlatform } from "@/lib/capacitor";
import { takeNativePhoto } from "@/lib/nativeCamera";
import OfflineStatusPill from "@/components/OfflineStatusPill";
import { 
  BookOpen,
  Plus,
  Clock,
  AlertTriangle,
  Info,
  CheckCircle2,
  MessageSquare,
  Search,
  Filter,
  Edit2,
  Trash2,
  Cloud,
  Users,
  Wrench,
  X,
  Camera,
  ZoomIn,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { submitOfflineFirst } from "@/lib/offline/submit";
import { cn } from "@/lib/utils";
import type { SiteDiaryEntry } from "@shared/schema";

type DiaryCategory = "general" | "incident" | "weather" | "trader" | "maintenance";
type DiaryPriority = "low" | "medium" | "high";
type IncidentSeverity = "low" | "medium" | "high" | "critical";

interface DiaryEntryPayload {
  title: string;
  content: string;
  category: string;
  priority: string;
  author?: string;
  severity?: string | null;
  location?: string | null;
  resolved?: boolean | null;
  photoUrl?: string | null;
}

const categoryConfig: Record<DiaryCategory, { icon: typeof Info; color: string; label: string }> = {
  general: { icon: Info, color: "bg-slate-100 text-slate-700", label: "General" },
  incident: { icon: AlertTriangle, color: "bg-red-100 text-red-700", label: "Incident" },
  weather: { icon: Cloud, color: "bg-blue-100 text-blue-700", label: "Weather" },
  trader: { icon: Users, color: "bg-emerald-100 text-emerald-700", label: "Trader" },
  maintenance: { icon: Wrench, color: "bg-amber-100 text-amber-700", label: "Maintenance" },
};

const priorityConfig: Record<DiaryPriority, { color: string; label: string }> = {
  low: { color: "bg-slate-100 text-slate-600", label: "Low" },
  medium: { color: "bg-amber-100 text-amber-700", label: "Medium" },
  high: { color: "bg-red-100 text-red-700", label: "High" },
};

const allCategories: DiaryCategory[] = ["general", "incident", "weather", "trader", "maintenance"];
const allPriorities: DiaryPriority[] = ["low", "medium", "high"];

export default function SiteDiary() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { marketId } = useParams<{ marketId: string }>();
  const queryClient = useQueryClient();
  const writeDisabled = useWriteDisabled();

  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<DiaryCategory | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<DiaryPriority | null>(null);
  const [editingEntry, setEditingEntry] = useState<SiteDiaryEntry | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [fullSizePhoto, setFullSizePhoto] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  const [newEntry, setNewEntry] = useState({
    title: "",
    content: "",
    category: "general" as DiaryCategory,
    priority: "medium" as DiaryPriority,
    severity: "low" as IncidentSeverity,
    location: "",
    resolved: false,
  });

  const [editForm, setEditForm] = useState({
    title: "",
    content: "",
    category: "general" as DiaryCategory,
    priority: "medium" as DiaryPriority,
    severity: "low" as IncidentSeverity,
    location: "",
    resolved: false,
  });

  const queryKey = [`/api/markets/${marketId}/diary`];

  const { data: entries = [], isLoading } = useQuery<SiteDiaryEntry[]>({
    queryKey,
    enabled: !!marketId,
  });

  const createMutation = useMutation({
    mutationFn: async ({ data, photo }: { data: DiaryEntryPayload; photo: File | null }) => {
      const formFields: Record<string, string> = {};
      Object.entries(data).forEach(([key, value]) => {
        if (value === null) {
          formFields[key] = '';
        } else if (value !== undefined) {
          formFields[key] = String(value);
        }
      });
      // Optimistic local entry so the diary list shows it immediately offline.
      const tempId = `diary_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const localPhotoUrl = photo ? URL.createObjectURL(photo) : null;
      const optimistic = {
        id: tempId,
        marketId,
        ...data,
        photoUrl: localPhotoUrl,
        createdAt: new Date().toISOString(),
      } as unknown as SiteDiaryEntry;
      queryClient.setQueryData<SiteDiaryEntry[]>(queryKey, (prev = []) => [optimistic, ...prev]);
      const result = await submitOfflineFirst({
        kind: 'diary:create',
        url: `/api/markets/${marketId}/diary`,
        method: 'POST',
        marketId,
        formFields,
        photos: photo ? [{ field: 'photo', file: photo }] : undefined,
        description: `Diary: ${data.title || data.content.slice(0, 40)}`,
        tempId,
      });
      if (!result.ok) throw new Error(result.error || 'Failed to create entry');
      return result.data ?? optimistic;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Entry Added", description: "Your diary entry has been saved" });
      setDialogOpen(false);
      setNewEntry({ title: "", content: "", category: "general", priority: "medium", severity: "low", location: "", resolved: false });
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(null);
      setPhotoPreview(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data, photo, removePhoto }: { id: string; data: Partial<DiaryEntryPayload>; photo?: File | null; removePhoto?: boolean }) => {
      const formFields: Record<string, string> = {};
      Object.entries(data).forEach(([key, value]) => {
        if (value === null) {
          formFields[key] = '';
        } else if (value !== undefined) {
          formFields[key] = String(value);
        }
      });
      if (removePhoto) formFields.removePhoto = 'true';
      const result = await submitOfflineFirst({
        kind: 'diary:update',
        url: `/api/markets/${marketId}/diary/${id}`,
        method: 'PUT',
        marketId,
        formFields,
        photos: photo ? [{ field: 'photo', file: photo }] : undefined,
        description: `Update diary entry`,
      });
      if (!result.ok) throw new Error(result.error || 'Failed to update entry');
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Entry Updated", description: "Your diary entry has been updated" });
      setEditDialogOpen(false);
      setEditingEntry(null);
      if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
      setEditPhotoFile(null);
      setEditPhotoPreview(null);
      setRemoveExistingPhoto(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/markets/${marketId}/diary/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "Entry Deleted", description: "The diary entry has been removed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete diary entry", variant: "destructive" });
    },
  });

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>, mode: 'create' | 'edit') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (mode === 'create') {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(file);
      setPhotoPreview(url);
    } else {
      if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
      setEditPhotoFile(file);
      setEditPhotoPreview(url);
      setRemoveExistingPhoto(false);
    }
  };

  const handleAddEntry = () => {
    if (newEntry.title && newEntry.content) {
      const data: DiaryEntryPayload = {
        title: newEntry.title,
        content: newEntry.content,
        category: newEntry.category,
        priority: newEntry.priority,
        author: user?.name || user?.email || "Market Manager",
      };
      if (newEntry.category === "incident") {
        data.severity = newEntry.severity;
        data.location = newEntry.location || null;
        data.resolved = newEntry.resolved;
      }
      createMutation.mutate({ data, photo: newEntry.category === "incident" ? photoFile : null });
    }
  };

  const handleEditEntry = (entry: SiteDiaryEntry) => {
    setEditingEntry(entry);
    setEditForm({
      title: entry.title || "",
      content: entry.content,
      category: (entry.category as DiaryCategory) || "general",
      priority: (entry.priority as DiaryPriority) || "medium",
      severity: (entry.severity as IncidentSeverity) || "low",
      location: entry.location || "",
      resolved: entry.resolved || false,
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(null);
    setRemoveExistingPhoto(false);
    setEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (editingEntry && editForm.content) {
      const data: Partial<DiaryEntryPayload> = {
        title: editForm.title,
        content: editForm.content,
        category: editForm.category,
        priority: editForm.priority,
      };
      if (editForm.category === "incident") {
        data.severity = editForm.severity;
        data.location = editForm.location || null;
        data.resolved = editForm.resolved;
      } else {
        data.severity = null;
        data.location = null;
        data.resolved = null;
      }
      updateMutation.mutate({
        id: editingEntry.id,
        data,
        photo: editForm.category === "incident" ? editPhotoFile : null,
        removePhoto: editForm.category === "incident" ? removeExistingPhoto : true,
      });
    }
  };

  const handleDeleteEntry = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleCategoryBadgeClick = (category: DiaryCategory) => {
    setCategoryFilter((prev) => (prev === category ? null : category));
  };

  const clearFilters = () => {
    setCategoryFilter(null);
    setPriorityFilter(null);
  };

  const hasActiveFilters = categoryFilter !== null || priorityFilter !== null;

  const filteredEntries = entries.filter((e) => {
    const matchesSearch =
      !searchQuery ||
      (e.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !categoryFilter || e.category === categoryFilter;
    const matchesPriority = !priorityFilter || e.priority === priorityFilter;
    return matchesSearch && matchesCategory && matchesPriority;
  });

  const stats = {
    total: entries.length,
    highPriority: entries.filter((e) => e.priority === "high").length,
    incidents: entries.filter((e) => e.category === "incident").length,
  };

  const formatTimestamp = (createdAt: string | Date) => {
    const date = new Date(createdAt);
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  };

  const getDisplayTitle = (entry: SiteDiaryEntry) => {
    if (entry.title) return entry.title;
    const firstLine = entry.content.split("\n")[0];
    return firstLine.length > 60 ? firstLine.slice(0, 60) + "…" : firstLine;
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Site Diary
            </h1>
            <p className="text-slate-500 mt-1">Log all market activities, incidents, and observations</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700" data-testid="button-new-entry">
                <Plus className="h-4 w-4" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Diary Entry</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <Input
                  placeholder="Entry title"
                  value={newEntry.title}
                  onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
                  data-testid="input-entry-title"
                />
                <Textarea
                  placeholder="Describe what happened..."
                  value={newEntry.content}
                  onChange={(e) => setNewEntry({ ...newEntry, content: e.target.value })}
                  className="min-h-[100px] max-h-[50vh] resize-y"
                  data-testid="textarea-entry-content"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    value={newEntry.category}
                    onValueChange={(val) => setNewEntry({ ...newEntry, category: val as DiaryCategory })}
                  >
                    <SelectTrigger data-testid="select-entry-category">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {allCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{categoryConfig[cat].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={newEntry.priority}
                    onValueChange={(val) => setNewEntry({ ...newEntry, priority: val as DiaryPriority })}
                  >
                    <SelectTrigger data-testid="select-entry-priority">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {allPriorities.map((p) => (
                        <SelectItem key={p} value={p}>{priorityConfig[p].label} Priority</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {newEntry.category === "incident" && (
                  <div className="space-y-3 p-3 rounded-lg border border-red-200 bg-red-50/50">
                    <p className="text-sm font-medium text-red-700">Incident Details</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Select
                        value={newEntry.severity}
                        onValueChange={(val) => setNewEntry({ ...newEntry, severity: val as IncidentSeverity })}
                      >
                        <SelectTrigger data-testid="select-entry-severity">
                          <SelectValue placeholder="Severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Location (optional)"
                        value={newEntry.location}
                        onChange={(e) => setNewEntry({ ...newEntry, location: e.target.value })}
                        data-testid="input-entry-location"
                      />
                    </div>
                    <div>
                      <p className="text-sm text-red-700 mb-2">Photo (optional)</p>
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        className="hidden"
                        onChange={(e) => handlePhotoSelect(e, 'create')}
                        data-testid="input-entry-photo"
                      />
                      {photoPreview ? (
                        <div className="relative inline-block">
                          <img src={photoPreview} alt="Preview" className="h-24 w-24 object-cover rounded-lg border" data-testid="img-entry-photo-preview" />
                          <button
                            type="button"
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
                            onClick={() => { setPhotoFile(null); setPhotoPreview(null); if (photoInputRef.current) photoInputRef.current.value = ''; }}
                            data-testid="button-remove-entry-photo"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={async () => {
                            if (isNativePlatform()) {
                              try {
                                const file = await takeNativePhoto({ source: 'prompt' });
                                if (file) {
                                  if (photoPreview) URL.revokeObjectURL(photoPreview);
                                  setPhotoFile(file);
                                  setPhotoPreview(URL.createObjectURL(file));
                                  return;
                                }
                              } catch { /* fall through to web input */ }
                            }
                            photoInputRef.current?.click();
                          }}
                          data-testid="button-add-entry-photo"
                        >
                          <Camera className="h-4 w-4" />
                          Add Photo
                        </Button>
                      )}
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newEntry.resolved}
                        onChange={(e) => setNewEntry({ ...newEntry, resolved: e.target.checked })}
                        className="rounded border-gray-300"
                        data-testid="checkbox-entry-resolved"
                      />
                      <span className="text-sm">Resolved</span>
                    </label>
                  </div>
                )}
                <Button
                  className="w-full bg-gradient-to-r from-blue-500 to-indigo-600"
                  onClick={handleAddEntry}
                  disabled={!newEntry.title || !newEntry.content || createMutation.isPending || writeDisabled}
                  title={writeDisabled ? "Start the market to save diary entries" : undefined}
                  data-testid="button-save-entry"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  {createMutation.isPending ? "Saving..." : "Save Entry"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Diary Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Input
                placeholder="Entry title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                data-testid="input-edit-title"
              />
              <Textarea
                placeholder="Describe what happened..."
                value={editForm.content}
                onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                className="min-h-[100px] max-h-[50vh] resize-y"
                data-testid="textarea-edit-content"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  value={editForm.category}
                  onValueChange={(val) => setEditForm({ ...editForm, category: val as DiaryCategory })}
                >
                  <SelectTrigger data-testid="select-edit-category">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {allCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{categoryConfig[cat].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={editForm.priority}
                  onValueChange={(val) => setEditForm({ ...editForm, priority: val as DiaryPriority })}
                >
                  <SelectTrigger data-testid="select-edit-priority">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {allPriorities.map((p) => (
                      <SelectItem key={p} value={p}>{priorityConfig[p].label} Priority</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {editForm.category === "incident" && (
                <div className="space-y-3 p-3 rounded-lg border border-red-200 bg-red-50/50">
                  <p className="text-sm font-medium text-red-700">Incident Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      value={editForm.severity}
                      onValueChange={(val) => setEditForm({ ...editForm, severity: val as IncidentSeverity })}
                    >
                      <SelectTrigger data-testid="select-edit-severity">
                        <SelectValue placeholder="Severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Location (optional)"
                      value={editForm.location}
                      onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      data-testid="input-edit-location"
                    />
                  </div>
                  <div>
                    <p className="text-sm text-red-700 mb-2">Photo (optional)</p>
                    <input
                      ref={editPhotoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/jpg"
                      className="hidden"
                      onChange={(e) => handlePhotoSelect(e, 'edit')}
                      data-testid="input-edit-photo"
                    />
                    {editPhotoPreview ? (
                      <div className="relative inline-block">
                        <img src={editPhotoPreview} alt="Preview" className="h-24 w-24 object-cover rounded-lg border" data-testid="img-edit-photo-preview" />
                        <button
                          type="button"
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
                          onClick={() => { setEditPhotoFile(null); setEditPhotoPreview(null); if (editPhotoInputRef.current) editPhotoInputRef.current.value = ''; }}
                          data-testid="button-remove-edit-photo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : editingEntry?.photoUrl && !removeExistingPhoto ? (
                      <div className="relative inline-block">
                        <img src={editingEntry.photoUrl} alt="Current" className="h-24 w-24 object-cover rounded-lg border" data-testid="img-edit-existing-photo" />
                        <button
                          type="button"
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5"
                          onClick={() => setRemoveExistingPhoto(true)}
                          data-testid="button-remove-existing-photo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={async () => {
                          if (isNativePlatform()) {
                            try {
                              const file = await takeNativePhoto({ source: 'prompt' });
                              if (file) {
                                if (editPhotoPreview) URL.revokeObjectURL(editPhotoPreview);
                                setEditPhotoFile(file);
                                setEditPhotoPreview(URL.createObjectURL(file));
                                setRemoveExistingPhoto(false);
                                return;
                              }
                            } catch { /* fall through to web input */ }
                          }
                          editPhotoInputRef.current?.click();
                        }}
                        data-testid="button-add-edit-photo"
                      >
                        <Camera className="h-4 w-4" />
                        {editingEntry?.photoUrl ? "Replace Photo" : "Add Photo"}
                      </Button>
                    )}
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.resolved}
                      onChange={(e) => setEditForm({ ...editForm, resolved: e.target.checked })}
                      className="rounded border-gray-300"
                      data-testid="checkbox-edit-resolved"
                    />
                    <span className="text-sm">Resolved</span>
                  </label>
                </div>
              )}
              <Button
                className="w-full bg-gradient-to-r from-blue-500 to-indigo-600"
                onClick={handleSaveEdit}
                disabled={!editForm.content || updateMutation.isPending || writeDisabled}
                title={writeDisabled ? "Start the market to edit diary entries" : undefined}
                data-testid="button-save-edit"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur border-l-4 border-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-900" data-testid="text-total-entries">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Entries</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50 border-red-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-red-600" data-testid="text-high-priority">{stats.highPriority}</p>
              <p className="text-sm text-red-700">High Priority</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-amber-50 border-amber-100 border-l-4 border-l-primary/20">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600" data-testid="text-incidents">{stats.incidents}</p>
              <p className="text-sm text-amber-700">Incidents</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search diary entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-entries"
            />
          </div>
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger asChild>
              <Button
                variant={hasActiveFilters ? "default" : "outline"}
                className={`gap-2 ${hasActiveFilters ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
                data-testid="button-filter-entries"
              >
                <Filter className="h-4 w-4" />
                Filter
                {hasActiveFilters && (
                  <span className="ml-1 bg-white/20 rounded-full px-1.5 text-xs">
                    {(categoryFilter ? 1 : 0) + (priorityFilter ? 1 : 0)}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-4" align="end">
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Category</p>
                  <div className="flex flex-wrap gap-1.5">
                    {allCategories.map((cat) => (
                      <Badge
                        key={cat}
                        className={`cursor-pointer transition-all ${
                          categoryFilter === cat
                            ? "ring-2 ring-blue-500 ring-offset-1"
                            : ""
                        } ${categoryConfig[cat].color}`}
                        onClick={() => setCategoryFilter((prev) => (prev === cat ? null : cat))}
                        data-testid={`filter-category-${cat}`}
                      >
                        {categoryConfig[cat].label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Priority</p>
                  <div className="flex flex-wrap gap-1.5">
                    {allPriorities.map((p) => (
                      <Badge
                        key={p}
                        className={`cursor-pointer transition-all ${
                          priorityFilter === p
                            ? "ring-2 ring-blue-500 ring-offset-1"
                            : ""
                        } ${priorityConfig[p].color}`}
                        onClick={() => setPriorityFilter((prev) => (prev === p ? null : p))}
                        data-testid={`filter-priority-${p}`}
                      >
                        {priorityConfig[p].label}
                      </Badge>
                    ))}
                  </div>
                </div>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-slate-500"
                    onClick={clearFilters}
                    data-testid="button-clear-filters"
                  >
                    <X className="h-3 w-3 mr-1" />
                    Clear All Filters
                  </Button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-500">Active filters:</span>
            {categoryFilter && (
              <Badge
                className={`cursor-pointer gap-1 ${categoryConfig[categoryFilter].color}`}
                onClick={() => setCategoryFilter(null)}
                data-testid="chip-active-category"
              >
                {categoryConfig[categoryFilter].label}
                <X className="h-3 w-3" />
              </Badge>
            )}
            {priorityFilter && (
              <Badge
                className={`cursor-pointer gap-1 ${priorityConfig[priorityFilter].color}`}
                onClick={() => setPriorityFilter(null)}
                data-testid="chip-active-priority"
              >
                {priorityConfig[priorityFilter].label}
                <X className="h-3 w-3" />
              </Badge>
            )}
            <Button variant="ghost" size="sm" className="text-xs text-slate-400 h-6 px-2" onClick={clearFilters} data-testid="button-clear-all">
              Clear all
            </Button>
          </div>
        )}

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-slate-400" />
            Today's Log
          </h2>

          {isLoading ? (
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
              <CardContent className="p-12 text-center">
                <p className="text-slate-500">Loading entries...</p>
              </CardContent>
            </Card>
          ) : filteredEntries.length === 0 ? (
            <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
              <CardContent className="p-12 text-center">
                <MessageSquare className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">
                  {hasActiveFilters || searchQuery ? "No entries match your filters" : "No entries found"}
                </p>
                {hasActiveFilters ? (
                  <Button variant="outline" className="mt-4" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => setDialogOpen(true)}
                  >
                    Add First Entry
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-200" />
              <div className="space-y-4">
                {filteredEntries.map((entry) => {
                  const rawCat = entry.category || "general";
                  const cat: DiaryCategory = rawCat in categoryConfig ? (rawCat as DiaryCategory) : "general";
                  const pri = (entry.priority as DiaryPriority) || "low";
                  const catCfg = categoryConfig[cat];
                  const Icon = catCfg.icon;

                  return (
                    <div key={entry.id} className="relative pl-16" data-testid={`card-entry-${entry.id}`}>
                      <div className={`absolute left-3 w-6 h-6 rounded-full flex items-center justify-center ${catCfg.color}`}>
                        <Icon className="h-3 w-3" />
                      </div>
                      <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur hover:shadow-xl transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2 flex-wrap">
                                <Badge
                                  className={`cursor-pointer hover:opacity-80 transition-opacity ${catCfg.color} ${categoryFilter === cat ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
                                  onClick={() => handleCategoryBadgeClick(cat)}
                                  data-testid={`badge-category-${entry.id}`}
                                >
                                  {catCfg.label}
                                </Badge>
                                <Badge className={priorityConfig[pri].color} data-testid={`badge-priority-${entry.id}`}>
                                  {priorityConfig[pri].label}
                                </Badge>
                                <span className="text-sm text-slate-400 flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> {formatTimestamp(entry.createdAt)}
                                </span>
                                <OfflineStatusPill matcher={entry.id} />
                              </div>
                              {entry.category === "incident" && entry.severity && (
                                <Badge className={cn(
                                  "text-xs",
                                  entry.severity === "critical" ? "bg-red-600 text-white" :
                                  entry.severity === "high" ? "bg-orange-100 text-orange-700" :
                                  entry.severity === "medium" ? "bg-yellow-100 text-yellow-700" :
                                  "bg-gray-100 text-gray-600"
                                )} data-testid={`badge-severity-${entry.id}`}>
                                  {entry.severity}
                                </Badge>
                              )}
                              {entry.category === "incident" && entry.resolved !== null && (
                                <Badge variant="outline" className={cn(
                                  "text-xs",
                                  entry.resolved ? "bg-green-50 text-green-700 border-green-200" : "bg-amber-50 text-amber-700 border-amber-200"
                                )} data-testid={`badge-resolved-${entry.id}`}>
                                  {entry.resolved ? "Resolved" : "Open"}
                                </Badge>
                              )}
                              <h3 className="font-semibold text-slate-900" data-testid={`text-title-${entry.id}`}>{getDisplayTitle(entry)}</h3>
                              <p className="text-slate-600 mt-1" data-testid={`text-content-${entry.id}`}>{entry.content}</p>
                              {entry.category === "incident" && entry.location && (
                                <p className="text-xs text-slate-500 mt-1">Location: {entry.location}</p>
                              )}
                              {entry.category === "incident" && entry.photoUrl && (
                                <div className="mt-2">
                                  <button
                                    type="button"
                                    className="relative group rounded-lg overflow-hidden border border-slate-200 inline-block"
                                    onClick={() => setFullSizePhoto(entry.photoUrl!)}
                                    data-testid={`img-thumbnail-${entry.id}`}
                                  >
                                    <img src={entry.photoUrl} alt="Incident photo" className="h-20 w-20 object-cover" />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                      <ZoomIn className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  </button>
                                </div>
                              )}
                              {entry.author && (
                                <div className="flex items-center gap-2 mt-3">
                                  <Avatar className="h-6 w-6">
                                    <AvatarFallback className="text-xs bg-slate-100">
                                      {entry.author.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-sm text-slate-500">{entry.author}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Edit entry"
                                className="text-slate-400 hover:text-slate-600"
                                onClick={() => handleEditEntry(entry)}
                                data-testid={`button-edit-${entry.id}`}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Delete entry"
                                className="text-slate-400 hover:text-red-600"
                                onClick={() => handleDeleteEntry(entry.id)}
                                disabled={deleteMutation.isPending || writeDisabled}
                                title={writeDisabled ? "Start the market to delete entries" : undefined}
                                data-testid={`button-delete-${entry.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <Dialog open={!!fullSizePhoto} onOpenChange={() => setFullSizePhoto(null)}>
          <DialogContent className="sm:max-w-2xl p-2">
            <DialogHeader>
              <DialogTitle className="sr-only">Incident Photo</DialogTitle>
            </DialogHeader>
            {fullSizePhoto && (
              <img
                src={fullSizePhoto}
                alt="Incident photo full size"
                className="w-full h-auto rounded-lg"
                data-testid="img-fullsize-photo"
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MarketManagerLayout>
  );
}
