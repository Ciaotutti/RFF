import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  ClipboardCheck,
  Plus,
  Trash2,
  GripVertical,
  Save,
  Loader2,
  PencilLine,
  Check,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  DEFAULT_OPENING_TEMPLATE,
  DEFAULT_CLOSING_TEMPLATE,
  type SiteCheckTemplateCategory as TemplateCategory,
} from "@shared/site-checks-defaults";

function generateItemId(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) + "-" + Date.now().toString(36);
}

function TemplateSectionEditor({
  template,
  onUpdate,
  testIdPrefix,
}: {
  template: TemplateCategory[];
  onUpdate: (updater: (prev: TemplateCategory[]) => TemplateCategory[]) => void;
  testIdPrefix: string;
}) {
  const [editingCategory, setEditingCategory] = useState<{ catIndex: number; value: string } | null>(null);
  const [editingItem, setEditingItem] = useState<{ catIndex: number; itemIndex: number; value: string } | null>(null);
  const [newItemInputs, setNewItemInputs] = useState<Record<number, string>>({});
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

  const dragCatRef = useRef<number | null>(null);
  const dragItemRef = useRef<{ catIndex: number; itemIndex: number } | null>(null);
  const [dragOverCat, setDragOverCat] = useState<number | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ catIndex: number; itemIndex: number } | null>(null);

  const deleteCategory = (catIndex: number) => {
    onUpdate((prev) => prev.filter((_, i) => i !== catIndex));
  };

  const renameCategory = (catIndex: number, newName: string) => {
    onUpdate((prev) => {
      const next = [...prev];
      next[catIndex] = { ...next[catIndex], category: newName };
      return next;
    });
  };

  const addCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    onUpdate((prev) => [...prev, { category: name, items: [] }]);
    setNewCategoryName("");
    setShowNewCategoryInput(false);
  };

  const deleteItem = (catIndex: number, itemIndex: number) => {
    onUpdate((prev) =>
      prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        return { ...cat, items: cat.items.filter((_, ii) => ii !== itemIndex) };
      })
    );
  };

  const editItem = (catIndex: number, itemIndex: number, newLabel: string) => {
    onUpdate((prev) =>
      prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        const items = [...cat.items];
        items[itemIndex] = { ...items[itemIndex], label: newLabel };
        return { ...cat, items };
      })
    );
  };

  const toggleRequiresNote = (catIndex: number, itemIndex: number) => {
    onUpdate((prev) =>
      prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        const items = [...cat.items];
        items[itemIndex] = { ...items[itemIndex], requiresNote: !items[itemIndex].requiresNote };
        return { ...cat, items };
      })
    );
  };

  const addItem = (catIndex: number) => {
    const label = (newItemInputs[catIndex] || "").trim();
    if (!label) return;
    onUpdate((prev) =>
      prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        return { ...cat, items: [...cat.items, { id: generateItemId(label), label }] };
      })
    );
    setNewItemInputs((prev) => ({ ...prev, [catIndex]: "" }));
  };

  const handleCategoryDragStart = (e: React.DragEvent, catIndex: number) => {
    dragCatRef.current = catIndex;
    dragItemRef.current = null;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("type", "category");
  };

  const handleCategoryDragOver = (e: React.DragEvent, catIndex: number) => {
    e.preventDefault();
    if (dragCatRef.current === null || dragCatRef.current === catIndex) return;
    e.dataTransfer.dropEffect = "move";
    setDragOverCat(catIndex);
  };

  const handleCategoryDrop = (e: React.DragEvent, catIndex: number) => {
    e.preventDefault();
    if (dragCatRef.current === null || dragCatRef.current === catIndex) return;
    const from = dragCatRef.current;
    onUpdate((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(catIndex, 0, moved);
      return next;
    });
    setDragOverCat(null);
    dragCatRef.current = null;
  };

  const handleCategoryDragEnd = () => {
    setDragOverCat(null);
    dragCatRef.current = null;
  };

  const handleItemDragStart = (e: React.DragEvent, catIndex: number, itemIndex: number) => {
    dragItemRef.current = { catIndex, itemIndex };
    dragCatRef.current = null;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("type", "item");
    e.stopPropagation();
  };

  const handleItemDragOver = (e: React.DragEvent, catIndex: number, itemIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragItemRef.current) return;
    if (dragItemRef.current.catIndex !== catIndex || dragItemRef.current.itemIndex === itemIndex) return;
    e.dataTransfer.dropEffect = "move";
    setDragOverItem({ catIndex, itemIndex });
  };

  const handleItemDrop = (e: React.DragEvent, catIndex: number, itemIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragItemRef.current) return;
    const { catIndex: fromCat, itemIndex: fromItem } = dragItemRef.current;
    if (fromCat !== catIndex || fromItem === itemIndex) return;
    onUpdate((prev) =>
      prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        const items = [...cat.items];
        const [moved] = items.splice(fromItem, 1);
        items.splice(itemIndex, 0, moved);
        return { ...cat, items };
      })
    );
    setDragOverItem(null);
    dragItemRef.current = null;
  };

  const handleItemDragEnd = () => {
    setDragOverItem(null);
    dragItemRef.current = null;
  };

  return (
    <div className="space-y-4">
      {template.map((cat, catIndex) => (
        <Card
          key={catIndex}
          data-testid={`${testIdPrefix}-card-category-${catIndex}`}
          draggable
          onDragStart={(e) => handleCategoryDragStart(e, catIndex)}
          onDragOver={(e) => handleCategoryDragOver(e, catIndex)}
          onDrop={(e) => handleCategoryDrop(e, catIndex)}
          onDragEnd={handleCategoryDragEnd}
          className={cn(
            "transition-all",
            dragOverCat === catIndex && "ring-2 ring-primary ring-offset-1 opacity-75"
          )}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div
                className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
                title="Drag to reorder category"
              >
                <GripVertical className="h-5 w-5" />
              </div>

              <div className="flex-1 min-w-0">
                {editingCategory?.catIndex === catIndex ? (
                  <div className="flex items-center gap-2">
                    <Input
                      data-testid={`${testIdPrefix}-input-category-name-${catIndex}`}
                      value={editingCategory.value}
                      onChange={(e) => setEditingCategory({ catIndex, value: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          renameCategory(catIndex, editingCategory.value);
                          setEditingCategory(null);
                        } else if (e.key === "Escape") {
                          setEditingCategory(null);
                        }
                      }}
                      className="h-8 text-base font-semibold"
                      autoFocus
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-green-600"
                      data-testid={`${testIdPrefix}-button-confirm-category-rename-${catIndex}`}
                      onClick={() => {
                        renameCategory(catIndex, editingCategory.value);
                        setEditingCategory(null);
                      }}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground"
                      data-testid={`${testIdPrefix}-button-cancel-category-rename-${catIndex}`}
                      onClick={() => setEditingCategory(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <CardTitle className="text-base flex items-center gap-2">
                    {cat.category}
                    <button
                      data-testid={`${testIdPrefix}-button-edit-category-${catIndex}`}
                      onClick={() => setEditingCategory({ catIndex, value: cat.category })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <PencilLine className="h-3.5 w-3.5" />
                    </button>
                  </CardTitle>
                )}
              </div>

              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                data-testid={`${testIdPrefix}-button-delete-category-${catIndex}`}
                onClick={() => deleteCategory(catIndex)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-1">
            {cat.items.map((item, itemIndex) => (
              <div
                key={itemIndex}
                className={cn(
                  "flex items-start gap-2 group rounded-md py-1 px-1 transition-all",
                  dragOverItem?.catIndex === catIndex && dragOverItem?.itemIndex === itemIndex
                    ? "ring-2 ring-primary ring-offset-1 bg-primary/5"
                    : "hover:bg-muted/30"
                )}
                data-testid={`${testIdPrefix}-row-item-${catIndex}-${itemIndex}`}
                draggable
                onDragStart={(e) => handleItemDragStart(e, catIndex, itemIndex)}
                onDragOver={(e) => handleItemDragOver(e, catIndex, itemIndex)}
                onDrop={(e) => handleItemDrop(e, catIndex, itemIndex)}
                onDragEnd={handleItemDragEnd}
              >
                <div
                  className="cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground mt-0.5 shrink-0"
                  title="Drag to reorder item"
                >
                  <GripVertical className="h-4 w-4" />
                </div>

                <div className="flex-1 min-w-0">
                  {editingItem?.catIndex === catIndex && editingItem?.itemIndex === itemIndex ? (
                    <div className="flex items-start gap-2">
                      <Input
                        data-testid={`${testIdPrefix}-input-item-${catIndex}-${itemIndex}`}
                        value={editingItem.value}
                        onChange={(e) => setEditingItem({ catIndex, itemIndex, value: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            editItem(catIndex, itemIndex, editingItem.value);
                            setEditingItem(null);
                          } else if (e.key === "Escape") {
                            setEditingItem(null);
                          }
                        }}
                        className="h-8 text-sm"
                        autoFocus
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-green-600 shrink-0"
                        data-testid={`${testIdPrefix}-button-confirm-item-edit-${catIndex}-${itemIndex}`}
                        onClick={() => {
                          editItem(catIndex, itemIndex, editingItem.value);
                          setEditingItem(null);
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground shrink-0"
                        data-testid={`${testIdPrefix}-button-cancel-item-edit-${catIndex}-${itemIndex}`}
                        onClick={() => setEditingItem(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span
                        className="text-sm cursor-pointer hover:text-primary block leading-snug py-0.5 flex-1"
                        data-testid={`${testIdPrefix}-text-item-${catIndex}-${itemIndex}`}
                        onClick={() => setEditingItem({ catIndex, itemIndex, value: item.label })}
                      >
                        {item.label}
                      </span>
                      {item.requiresNote && (
                        <span className="text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded shrink-0">
                          Note required
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn("h-6 w-6", item.requiresNote ? "text-amber-600" : "text-muted-foreground")}
                    data-testid={`${testIdPrefix}-button-toggle-note-${catIndex}-${itemIndex}`}
                    onClick={() => toggleRequiresNote(catIndex, itemIndex)}
                    title={item.requiresNote ? "Remove note requirement" : "Require note when flagged"}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive"
                    data-testid={`${testIdPrefix}-button-delete-item-${catIndex}-${itemIndex}`}
                    onClick={() => deleteItem(catIndex, itemIndex)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}

            <div className="flex items-center gap-2 pt-2 border-t border-border/50 mt-2">
              <Input
                data-testid={`${testIdPrefix}-input-new-item-${catIndex}`}
                placeholder="Add new item..."
                value={newItemInputs[catIndex] || ""}
                onChange={(e) => setNewItemInputs((prev) => ({ ...prev, [catIndex]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addItem(catIndex);
                }}
                className="h-8 text-sm"
              />
              <Button
                variant="outline"
                size="sm"
                data-testid={`${testIdPrefix}-button-add-item-${catIndex}`}
                onClick={() => addItem(catIndex)}
                disabled={!(newItemInputs[catIndex] || "").trim()}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="pt-2">
        {showNewCategoryInput ? (
          <div className="flex items-center gap-2">
            <Input
              data-testid={`${testIdPrefix}-input-new-category-name`}
              placeholder="Category name..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addCategory();
                if (e.key === "Escape") {
                  setShowNewCategoryInput(false);
                  setNewCategoryName("");
                }
              }}
              className="max-w-xs"
              autoFocus
            />
            <Button
              data-testid={`${testIdPrefix}-button-confirm-add-category`}
              onClick={addCategory}
              disabled={!newCategoryName.trim()}
            >
              Add Category
            </Button>
            <Button
              variant="ghost"
              data-testid={`${testIdPrefix}-button-cancel-add-category`}
              onClick={() => {
                setShowNewCategoryInput(false);
                setNewCategoryName("");
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            data-testid={`${testIdPrefix}-button-add-category`}
            onClick={() => setShowNewCategoryInput(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Category
          </Button>
        )}
      </div>
    </div>
  );
}

export default function SiteChecksTemplate() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [openingTemplate, setOpeningTemplate] = useState<TemplateCategory[] | null>(null);
  const [closingTemplate, setClosingTemplate] = useState<TemplateCategory[] | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const { isLoading, data: templateData } = useQuery<{
    openingTemplate: TemplateCategory[] | null;
    closingTemplate: TemplateCategory[] | null;
    updatedAt?: string;
    updatedBy?: string;
  }>({
    queryKey: ["/api/site-checks-template"],
    queryFn: async () => {
      const res = await fetch("/api/site-checks-template");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  useEffect(() => {
    if (templateData !== undefined && openingTemplate === null) {
      setOpeningTemplate(templateData.openingTemplate ?? DEFAULT_OPENING_TEMPLATE);
      setClosingTemplate(templateData.closingTemplate ?? DEFAULT_CLOSING_TEMPLATE);
    }
  }, [templateData]);

  const saveMutation = useMutation({
    mutationFn: async (data: { opening: TemplateCategory[]; closing: TemplateCategory[] }) => {
      const res = await fetch("/api/site-checks-template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openingTemplate: data.opening,
          closingTemplate: data.closing,
          updatedBy: user?.name || "Organiser",
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/site-checks-template"] });
      setHasChanges(false);
      toast({ title: "Saved", description: "Site checks template has been updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateOpening = useCallback((updater: (prev: TemplateCategory[]) => TemplateCategory[]) => {
    setOpeningTemplate((prev) => {
      const next = updater(prev ?? DEFAULT_OPENING_TEMPLATE);
      setHasChanges(true);
      return next;
    });
  }, []);

  const updateClosing = useCallback((updater: (prev: TemplateCategory[]) => TemplateCategory[]) => {
    setClosingTemplate((prev) => {
      const next = updater(prev ?? DEFAULT_CLOSING_TEMPLATE);
      setHasChanges(true);
      return next;
    });
  }, []);

  const activeOpening = openingTemplate ?? DEFAULT_OPENING_TEMPLATE;
  const activeClosing = closingTemplate ?? DEFAULT_CLOSING_TEMPLATE;

  if (isLoading && openingTemplate === null) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-site-checks-title">
              <ClipboardCheck className="h-6 w-6 text-primary" />
              Site Checks Template
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Configure the opening and closing check items used by market managers. Changes are reflected immediately. Drag the grip handle to reorder categories and items.
            </p>
          </div>
          <Button
            data-testid="button-save-site-checks"
            onClick={() => saveMutation.mutate({ opening: activeOpening, closing: activeClosing })}
            disabled={!hasChanges || saveMutation.isPending}
            className="shrink-0"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>

        <Tabs defaultValue="opening" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="opening" data-testid="tab-opening-checks" className="flex items-center gap-2">
              <Sun className="h-4 w-4" />
              Opening Checks
            </TabsTrigger>
            <TabsTrigger value="closing" data-testid="tab-closing-checks" className="flex items-center gap-2">
              <Moon className="h-4 w-4" />
              Closing Checks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="opening" className="mt-4">
            <TemplateSectionEditor
              template={activeOpening}
              onUpdate={updateOpening}
              testIdPrefix="opening"
            />
          </TabsContent>

          <TabsContent value="closing" className="mt-4">
            <TemplateSectionEditor
              template={activeClosing}
              onUpdate={updateClosing}
              testIdPrefix="closing"
            />
          </TabsContent>
        </Tabs>

        {hasChanges && (
          <div className="sticky bottom-4 flex justify-end">
            <Button
              data-testid="button-save-site-checks-sticky"
              onClick={() => saveMutation.mutate({ opening: activeOpening, closing: activeClosing })}
              disabled={saveMutation.isPending}
              size="lg"
              className="shadow-lg"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Changes
            </Button>
          </div>
        )}
      </div>
    </OrganiserLayout>
  );
}
