import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Pencil, Save, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag } from "@shared/tagConstants";
import { useTraderDetail } from "./TraderDetailContext";

export default function MarketAccessSection() {
  const {
    categories, togglingCategory,
    editingMarketTags, setEditingMarketTags,
    editMarketPrimaryTag, setEditMarketPrimaryTag,
    editMarketSubTags, setEditMarketSubTags,
    savingMarketTags, isCategoryAssigned,
    toggleCategoryAccess, startEditingMarketTags,
    saveMarketTags, getAccessTagDisplay,
  } = useTraderDetail();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Market Access
        </CardTitle>
        <CardDescription>
          Toggle venues on or off to control which events this trader can request spots for.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No market venues configured yet.
          </p>
        ) : (
          <div className="space-y-3">
            {categories.map((category) => {
              const isAssigned = isCategoryAssigned(category.id);
              const isToggling = togglingCategory === category.id;
              const tagDisplay = isAssigned ? getAccessTagDisplay(category.id) : null;
              const isEditing = editingMarketTags === category.id;

              return (
                <div
                  key={category.id}
                  className={`rounded-lg border transition-colors ${
                    isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                  }`}
                  data-testid={`category-row-${category.id}`}
                >
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isAssigned ? 'bg-green-100' : 'bg-muted'
                      }`}>
                        <MapPin className={`h-4 w-4 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-medium text-sm truncate">{category.name}</h4>
                        {category.location && (
                          <p className="text-xs text-muted-foreground truncate">{category.location}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isAssigned && tagDisplay && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] border",
                            tagDisplay.primaryTag === 'produce' && "bg-green-50 text-green-800 border-green-300",
                            tagDisplay.primaryTag === 'food' && "bg-amber-50 text-amber-800 border-amber-300",
                            tagDisplay.primaryTag === 'crafts' && "bg-purple-50 text-purple-800 border-purple-300",
                          )}
                          data-testid={`badge-market-tag-${category.id}`}
                        >
                          {PRIMARY_TAG_LABELS[tagDisplay.primaryTag as PrimaryTag] || tagDisplay.primaryTag}
                          {tagDisplay.isOverride && <span className="ml-1 opacity-60">(override)</span>}
                        </Badge>
                      )}
                      {isAssigned && !isEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => startEditingMarketTags(category.id)}
                          data-testid={`button-edit-market-tags-${category.id}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                      )}
                      <Switch
                        checked={isAssigned}
                        onCheckedChange={() => toggleCategoryAccess(category)}
                        disabled={isToggling}
                        data-testid={`toggle-category-${category.id}`}
                      />
                      {isToggling && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                    </div>
                  </div>
                  {isAssigned && isEditing && (
                    <div className="px-3 pb-3 border-t bg-white/50 space-y-3">
                      <div className="pt-2">
                        <Label className="text-xs font-medium mb-1 block">Category for {category.name}</Label>
                        <Select
                          value={editMarketPrimaryTag}
                          onValueChange={(val) => {
                            setEditMarketPrimaryTag(val as PrimaryTag);
                            if (val !== editMarketPrimaryTag) setEditMarketSubTags({});
                          }}
                          data-testid={`select-edit-market-tag-${category.id}`}
                        >
                          <SelectTrigger className="h-8 text-xs" data-testid={`select-edit-market-tag-trigger-${category.id}`}>
                            <SelectValue placeholder="Select category..." />
                          </SelectTrigger>
                          <SelectContent>
                            {PRIMARY_TAGS.map((tag) => (
                              <SelectItem key={tag} value={tag}>{PRIMARY_TAG_LABELS[tag]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {editMarketPrimaryTag && SUB_CATEGORIES_BY_PRIMARY[editMarketPrimaryTag]?.map((cat) => (
                        <div key={cat.key}>
                          <Label className="text-xs font-medium mb-1 block">{cat.label}</Label>
                          <div className="flex flex-wrap gap-1">
                            {cat.options.map((option) => {
                              const isSelected = (editMarketSubTags[cat.key] || []).includes(option);
                              return (
                                <Badge
                                  key={option}
                                  variant={isSelected ? "default" : "outline"}
                                  className={`cursor-pointer transition-colors text-[10px] py-0.5 px-1.5 ${
                                    isSelected
                                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                      : "hover:bg-muted"
                                  }`}
                                  onClick={() => {
                                    setEditMarketSubTags(prev => {
                                      const current = prev[cat.key] || [];
                                      const exists = current.includes(option);
                                      return {
                                        ...prev,
                                        [cat.key]: exists
                                          ? current.filter(t => t !== option)
                                          : [...current, option],
                                      };
                                    });
                                  }}
                                  data-testid={`edit-market-subtag-${category.id}-${cat.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                                >
                                  {isSelected && <Check className="h-2.5 w-2.5 mr-0.5" />}
                                  {option}
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => saveMarketTags(category.id)}
                          disabled={!editMarketPrimaryTag || savingMarketTags}
                          data-testid={`button-save-market-tags-${category.id}`}
                        >
                          {savingMarketTags ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
                          Save
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setEditingMarketTags(null)}
                          data-testid={`button-cancel-market-tags-${category.id}`}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                  {isAssigned && !isEditing && tagDisplay?.subTags && (() => {
                    try {
                      const parsed: Record<string, string[]> = JSON.parse(tagDisplay.subTags!);
                      const allTags = Object.values(parsed).flat();
                      if (allTags.length === 0) return null;
                      return (
                        <div className="px-3 pb-2 flex flex-wrap gap-1">
                          {allTags.slice(0, 5).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                          ))}
                          {allTags.length > 5 && (
                            <Badge variant="secondary" className="text-[10px]">+{allTags.length - 5} more</Badge>
                          )}
                        </div>
                      );
                    } catch {
                      return null;
                    }
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
