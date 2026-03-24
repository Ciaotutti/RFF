import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  ShieldCheck,
  Plus,
  Trash2,
  GripVertical,
  Save,
  Loader2,
  PencilLine,
  Check,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface ChecklistCategory {
  category: string;
  items: string[];
}

const DEFAULT_TEMPLATE: ChecklistCategory[] = [
  {
    category: "General",
    items: [
      "Correct Food Allergies Signage is displayed (Allergen Matrix or 'Please Ask for information on Allergens' sign)",
      "First Aid kit onsite (blue plasters & burns kit) — required if utilising knives or open flames",
      "Floor matting is installed within the stall (all hot food traders)",
      "Safe distance and protection from customers and cooking equipment (open flame, heat sources, hot liquids). Warning signs used where applicable",
      "RFF Policy maintained (approved food offer / no artificial drinks / biodegradable or compostable packaging & cutlery)",
      "Aprons / Protective Clothing — clean at start of each day, used only for food handling, disposable or cloth (required for all traders handling open food)",
      "Sneeze Guards / Food Covers — clear acrylic or glass sneeze guards, lidded containers or display cases for all open ready-to-eat food",
    ],
  },
  {
    category: "Food Hygiene / Food Safety",
    items: [
      "Fridge Temperature Checks — cold boxes/fridges maintained between 1–8°C (1–5°C good practice), records made at least 2x per day",
      "Freezer Temperature Checks — freezers maintained at -18°C minimum, records made at least 2x per day",
      "Cooked Food — temperature sheets reviewed, checks recorded every 1.5–2h or per batch, 73°C internal temp (or 70°C held for 2+ mins)",
      "Hot Holding — temperature sheets reviewed, checks recorded 3x per day, food held above +63°C, discarded after 2h period",
    ],
  },
  {
    category: "High-Risk Food Traders",
    items: [
      "Dedicated hand-wash sink available",
      "Hot water available at hand-wash station",
      "Handwash soap available at hand-wash station",
    ],
  },
  {
    category: "Gas",
    items: [
      "Correct fire extinguisher for GAS (min 6kg Powder)",
      "Gas fittings/connections — pipes attached with crimps NOT jubilee clips",
      "Gas pipes in good condition — not worn, cracked, holes or DIY repairs (e.g. tape)",
      "Appropriate spanners onsite",
      "Gas check sprays onsite",
      "Gas bottle on flat firm ground",
      "Gas bottle 1m or more away from ignition sources/appliances",
    ],
  },
  {
    category: "Electrical Equipment",
    items: [
      "Correct fire extinguisher for ELECTRICS (min 2kg CO2/Powder)",
      "All electrical equipment is PAT tested (check for PAT sticker, unless appliance less than one year old)",
      "No exposed cabling (coloured insulation/copper wire) — TURN OFF POWER if exposed copper wire found",
      "Setup is fit for purpose — no excessive level of equipment (e.g. 6000W fryer in 3000W rated plug is NOT acceptable)",
    ],
  },
  {
    category: "Fire Fighting Equipment",
    items: [
      "Electrical Appliances — min 2kg CO2/Powder extinguisher present",
      "Gas Appliances — min 6kg Powder extinguisher present",
      "Oil Appliances / Fryers — min 6kg wet chemical and fire blanket present",
    ],
  },
  {
    category: "Low-Risk Food Traders",
    items: [
      "Hand wash available (minimum cold water, soap and basin) — if preparing and handling foods",
      "Using tongs and/or gloves (Nitrile, Latex & Powder free) for all food handling",
      "No hand washing required for wrapped/packaged items only",
      "Regular temperature controls (if using cold storage — check time sheets)",
    ],
  },
  {
    category: "Alcohol Traders",
    items: [
      "Alcohol Signage displayed (legal serving measures & under-18s notice / Challenge 21)",
    ],
  },
];

export default function HsChecklist() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [template, setTemplate] = useState<ChecklistCategory[] | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ catIndex: number; value: string } | null>(null);
  const [editingItem, setEditingItem] = useState<{ catIndex: number; itemIndex: number; value: string } | null>(null);
  const [newItemInputs, setNewItemInputs] = useState<Record<number, string>>({});
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

  const dragCatRef = useRef<number | null>(null);
  const dragItemRef = useRef<{ catIndex: number; itemIndex: number } | null>(null);
  const [dragOverCat, setDragOverCat] = useState<number | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ catIndex: number; itemIndex: number } | null>(null);

  const { isLoading, data: templateData } = useQuery<{ template: ChecklistCategory[] | null; updatedAt?: string; updatedBy?: string }>({
    queryKey: ["/api/hs-checklist-template"],
    queryFn: async () => {
      const res = await fetch("/api/hs-checklist-template");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  useEffect(() => {
    if (templateData !== undefined && template === null) {
      setTemplate(templateData.template ?? DEFAULT_TEMPLATE);
    }
  }, [templateData]);

  const saveMutation = useMutation({
    mutationFn: async (tmpl: ChecklistCategory[]) => {
      const res = await fetch("/api/hs-checklist-template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: tmpl, updatedBy: user?.name || "Organiser" }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hs-checklist-template"] });
      setHasChanges(false);
      toast({ title: "Saved", description: "H&S checklist template has been updated." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateTemplate = useCallback((updater: (prev: ChecklistCategory[]) => ChecklistCategory[]) => {
    setTemplate((prev) => {
      const next = updater(prev ?? DEFAULT_TEMPLATE);
      setHasChanges(true);
      return next;
    });
  }, []);

  const deleteCategory = (catIndex: number) => {
    updateTemplate((prev) => prev.filter((_, i) => i !== catIndex));
  };

  const renameCategory = (catIndex: number, newName: string) => {
    updateTemplate((prev) => {
      const next = [...prev];
      next[catIndex] = { ...next[catIndex], category: newName };
      return next;
    });
  };

  const addCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    updateTemplate((prev) => [...prev, { category: name, items: [] }]);
    setNewCategoryName("");
    setShowNewCategoryInput(false);
  };

  const deleteItem = (catIndex: number, itemIndex: number) => {
    updateTemplate((prev) => {
      const next = prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        return { ...cat, items: cat.items.filter((_, ii) => ii !== itemIndex) };
      });
      return next;
    });
  };

  const editItem = (catIndex: number, itemIndex: number, newLabel: string) => {
    updateTemplate((prev) => {
      const next = prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        const items = [...cat.items];
        items[itemIndex] = newLabel;
        return { ...cat, items };
      });
      return next;
    });
  };

  const addItem = (catIndex: number) => {
    const label = (newItemInputs[catIndex] || "").trim();
    if (!label) return;
    updateTemplate((prev) => {
      const next = prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        return { ...cat, items: [...cat.items, label] };
      });
      return next;
    });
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
    updateTemplate((prev) => {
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
    updateTemplate((prev) => {
      const next = prev.map((cat, ci) => {
        if (ci !== catIndex) return cat;
        const items = [...cat.items];
        const [moved] = items.splice(fromItem, 1);
        items.splice(itemIndex, 0, moved);
        return { ...cat, items };
      });
      return next;
    });
    setDragOverItem(null);
    dragItemRef.current = null;
  };

  const handleItemDragEnd = () => {
    setDragOverItem(null);
    dragItemRef.current = null;
  };

  const activeTemplate = template ?? DEFAULT_TEMPLATE;

  if (isLoading && template === null) {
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
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-primary" />
              H&S Checklist Template
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              This is the global template used by market managers during trader check-ins. Changes are reflected immediately. Drag the grip handle to reorder categories and items.
            </p>
          </div>
          <Button
            data-testid="button-save-checklist"
            onClick={() => saveMutation.mutate(activeTemplate)}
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

        <div className="space-y-4">
          {activeTemplate.map((cat, catIndex) => (
            <Card
              key={catIndex}
              data-testid={`card-category-${catIndex}`}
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
                          data-testid={`input-category-name-${catIndex}`}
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
                          data-testid={`button-confirm-category-rename-${catIndex}`}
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
                          data-testid={`button-cancel-category-rename-${catIndex}`}
                          onClick={() => setEditingCategory(null)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <CardTitle className="text-base flex items-center gap-2">
                        {cat.category}
                        <button
                          data-testid={`button-edit-category-${catIndex}`}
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
                    data-testid={`button-delete-category-${catIndex}`}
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
                    data-testid={`row-item-${catIndex}-${itemIndex}`}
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
                            data-testid={`input-item-${catIndex}-${itemIndex}`}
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
                            data-testid={`button-confirm-item-edit-${catIndex}-${itemIndex}`}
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
                            data-testid={`button-cancel-item-edit-${catIndex}-${itemIndex}`}
                            onClick={() => setEditingItem(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <span
                          className="text-sm cursor-pointer hover:text-primary block leading-snug py-0.5"
                          data-testid={`text-item-${catIndex}-${itemIndex}`}
                          onClick={() => setEditingItem({ catIndex, itemIndex, value: item })}
                        >
                          {item}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground"
                        data-testid={`button-edit-item-${catIndex}-${itemIndex}`}
                        onClick={() => setEditingItem({ catIndex, itemIndex, value: item })}
                      >
                        <PencilLine className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        data-testid={`button-delete-item-${catIndex}-${itemIndex}`}
                        onClick={() => deleteItem(catIndex, itemIndex)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-2 pt-2 border-t border-border/50 mt-2">
                  <Input
                    data-testid={`input-new-item-${catIndex}`}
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
                    data-testid={`button-add-item-${catIndex}`}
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
        </div>

        <div className="pt-2">
          {showNewCategoryInput ? (
            <div className="flex items-center gap-2">
              <Input
                data-testid="input-new-category-name"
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
                data-testid="button-confirm-add-category"
                onClick={addCategory}
                disabled={!newCategoryName.trim()}
              >
                Add Category
              </Button>
              <Button
                variant="ghost"
                data-testid="button-cancel-add-category"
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
              data-testid="button-add-category"
              onClick={() => setShowNewCategoryInput(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          )}
        </div>

        {hasChanges && (
          <div className="sticky bottom-4 flex justify-end">
            <Button
              data-testid="button-save-checklist-sticky"
              onClick={() => saveMutation.mutate(activeTemplate)}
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
