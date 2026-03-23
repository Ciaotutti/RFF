import { useState, useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Check, X, Tag, Loader2, MapPin, ChevronDown, ChevronRight } from "lucide-react";
import {
  PRIMARY_TAGS,
  PRIMARY_TAG_LABELS,
  SUB_CATEGORIES_BY_PRIMARY,
  type PrimaryTag,
  type TraderSubTags,
} from "@shared/tagConstants";
import type { MarketCategory } from "@shared/schema";

export interface PerMarketTags {
  categoryId: string;
  primaryTag?: string;
  subTags?: string;
}

interface TraderTaggingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  traderName: string;
  actionLabel: string;
  onConfirm: (primaryTag: PrimaryTag, subTags: TraderSubTags, marketCategoryIds: string[], perMarketTags?: PerMarketTags[]) => void;
  isPending?: boolean;
  initialPrimaryTag?: string | null;
  initialSubTags?: string | null;
  initialMarketCategoryIds?: string[] | null;
}

export default function TraderTaggingDialog({
  open,
  onOpenChange,
  traderName,
  actionLabel,
  onConfirm,
  isPending = false,
  initialPrimaryTag,
  initialSubTags,
  initialMarketCategoryIds,
}: TraderTaggingDialogProps) {
  const [primaryTag, setPrimaryTag] = useState<PrimaryTag | "">("");
  const [subTags, setSubTags] = useState<TraderSubTags>({});
  const [selectedMarketCategoryIds, setSelectedMarketCategoryIds] = useState<string[]>([]);
  const [perMarketOverrides, setPerMarketOverrides] = useState<Record<string, { primaryTag: PrimaryTag | ""; subTags: TraderSubTags }>>({});
  const [expandedMarkets, setExpandedMarkets] = useState<string[]>([]);

  const { data: marketCategories = [] } = useQuery<MarketCategory[]>({
    queryKey: ['/api/market-categories'],
    queryFn: async () => {
      const response = await fetch('/api/market-categories', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch market categories');
      return response.json();
    },
    enabled: open,
  });

  useEffect(() => {
    if (open) {
      if (initialPrimaryTag && PRIMARY_TAGS.includes(initialPrimaryTag as PrimaryTag)) {
        setPrimaryTag(initialPrimaryTag as PrimaryTag);
      } else {
        setPrimaryTag("");
      }
      if (initialSubTags) {
        try {
          setSubTags(JSON.parse(initialSubTags));
        } catch {
          setSubTags({});
        }
      } else {
        setSubTags({});
      }
      setSelectedMarketCategoryIds(initialMarketCategoryIds || []);
      setPerMarketOverrides({});
      setExpandedMarkets([]);
    }
  }, [open, initialPrimaryTag, initialSubTags, initialMarketCategoryIds]);

  const handlePrimaryTagChange = useCallback((value: string) => {
    setPrimaryTag(value as PrimaryTag);
    setSubTags({});
  }, []);

  const toggleSubTag = useCallback((categoryKey: string, option: string) => {
    setSubTags((prev) => {
      const current = prev[categoryKey] || [];
      const exists = current.includes(option);
      return {
        ...prev,
        [categoryKey]: exists
          ? current.filter((t) => t !== option)
          : [...current, option],
      };
    });
  }, []);

  const toggleMarketCategory = useCallback((categoryId: string) => {
    setSelectedMarketCategoryIds((prev) => {
      const isRemoving = prev.includes(categoryId);
      if (isRemoving) {
        setPerMarketOverrides((prevOverrides) => {
          const next = { ...prevOverrides };
          delete next[categoryId];
          return next;
        });
        setExpandedMarkets((prevExp) => prevExp.filter((id) => id !== categoryId));
      }
      return isRemoving
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId];
    });
  }, []);

  const toggleMarketExpanded = useCallback((categoryId: string) => {
    setExpandedMarkets((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }, []);

  const setMarketPrimaryTag = useCallback((categoryId: string, tag: string) => {
    setPerMarketOverrides((prev) => ({
      ...prev,
      [categoryId]: {
        primaryTag: tag as PrimaryTag,
        subTags: tag !== prev[categoryId]?.primaryTag ? {} : (prev[categoryId]?.subTags || {}),
      },
    }));
  }, []);

  const toggleMarketSubTag = useCallback((categoryId: string, categoryKey: string, option: string) => {
    setPerMarketOverrides((prev) => {
      const current = prev[categoryId] || { primaryTag: "", subTags: {} };
      const currentTags = current.subTags[categoryKey] || [];
      const exists = currentTags.includes(option);
      return {
        ...prev,
        [categoryId]: {
          ...current,
          subTags: {
            ...current.subTags,
            [categoryKey]: exists
              ? currentTags.filter((t) => t !== option)
              : [...currentTags, option],
          },
        },
      };
    });
  }, []);

  const clearMarketOverride = useCallback((categoryId: string) => {
    setPerMarketOverrides((prev) => {
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
  }, []);

  const getEffectiveMarketTag = (categoryId: string): PrimaryTag | "" => {
    return perMarketOverrides[categoryId]?.primaryTag || primaryTag;
  };

  const handleConfirm = () => {
    if (!primaryTag) return;
    const perMarketTags: PerMarketTags[] = [];
    for (const categoryId of selectedMarketCategoryIds) {
      const override = perMarketOverrides[categoryId];
      if (override && override.primaryTag) {
        perMarketTags.push({
          categoryId,
          primaryTag: override.primaryTag,
          subTags: JSON.stringify(override.subTags),
        });
      }
    }
    onConfirm(primaryTag, subTags, selectedMarketCategoryIds, perMarketTags.length > 0 ? perMarketTags : undefined);
  };

  const handleClose = () => {
    setPrimaryTag("");
    setSubTags({});
    setSelectedMarketCategoryIds([]);
    setPerMarketOverrides({});
    setExpandedMarkets([]);
    onOpenChange(false);
  };

  const subCategories = primaryTag ? SUB_CATEGORIES_BY_PRIMARY[primaryTag] : [];

  const totalSelectedTags = Object.values(subTags).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Tag Trader
          </DialogTitle>
          <DialogDescription>
            Assign tags to <span className="font-semibold">{traderName}</span> before {actionLabel.toLowerCase()}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-1">
          <div>
            <Label className="text-sm font-medium mb-2 block">Default Primary Tag</Label>
            <Select
              value={primaryTag}
              onValueChange={handlePrimaryTagChange}
              data-testid="select-primary-tag"
            >
              <SelectTrigger data-testid="select-primary-tag-trigger">
                <SelectValue placeholder="Select a primary tag..." />
              </SelectTrigger>
              <SelectContent>
                {PRIMARY_TAGS.map((tag) => (
                  <SelectItem key={tag} value={tag} data-testid={`option-primary-${tag}`}>
                    {PRIMARY_TAG_LABELS[tag]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {primaryTag && (
            <>
              <Separator />
              <div className="space-y-5">
                <Label className="text-xs text-muted-foreground">Default Sub-Tags (applied to all markets unless overridden)</Label>
                {subCategories.map((category) => (
                  <div key={category.key}>
                    <Label className="text-sm font-medium mb-2 block">
                      {category.label}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {category.options.map((option) => {
                        const isSelected = (subTags[category.key] || []).includes(option);
                        return (
                          <Badge
                            key={option}
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer transition-colors text-xs py-1 px-2.5 ${
                              isSelected
                                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                : "hover:bg-muted"
                            }`}
                            onClick={() => toggleSubTag(category.key, option)}
                            data-testid={`tag-${category.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                          >
                            {isSelected && <Check className="h-3 w-3 mr-1" />}
                            {option}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {marketCategories.length > 0 && (
            <>
              <Separator />
              <div>
                <Label className="text-sm font-medium mb-2 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  Markets
                </Label>
                <p className="text-xs text-muted-foreground mb-2">Select markets, then optionally set a different category per market.</p>
                <div className="space-y-2">
                  {marketCategories.map((market) => {
                    const isSelected = selectedMarketCategoryIds.includes(market.id);
                    const isExpanded = expandedMarkets.includes(market.id);
                    const hasOverride = !!perMarketOverrides[market.id]?.primaryTag;
                    const effectiveTag = getEffectiveMarketTag(market.id);
                    return (
                      <div key={market.id} className="border rounded-lg">
                        <div className="flex items-center gap-2 p-2">
                          <Badge
                            variant={isSelected ? "default" : "outline"}
                            className={`cursor-pointer transition-colors text-xs py-1 px-2.5 flex-1 justify-start ${
                              isSelected
                                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                : "hover:bg-muted"
                            }`}
                            onClick={() => toggleMarketCategory(market.id)}
                            data-testid={`market-tag-${market.id}`}
                          >
                            {isSelected && <Check className="h-3 w-3 mr-1" />}
                            <MapPin className="h-3 w-3 mr-1" />
                            {market.name}
                            {isSelected && effectiveTag && (
                              <span className="ml-auto text-[10px] opacity-75">
                                {hasOverride ? `(${PRIMARY_TAG_LABELS[effectiveTag as PrimaryTag]})` : ""}
                              </span>
                            )}
                          </Badge>
                          {isSelected && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => toggleMarketExpanded(market.id)}
                              data-testid={`button-expand-market-${market.id}`}
                            >
                              {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                              {hasOverride ? "Edit Override" : "Set Override"}
                            </Button>
                          )}
                        </div>
                        {isSelected && isExpanded && (
                          <div className="px-3 pb-3 pt-1 border-t bg-muted/30 space-y-3">
                            <div className="flex items-center justify-between">
                              <Label className="text-xs font-medium">Category override for {market.name}</Label>
                              {hasOverride && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-2 text-xs text-muted-foreground"
                                  onClick={() => clearMarketOverride(market.id)}
                                  data-testid={`button-clear-override-${market.id}`}
                                >
                                  <X className="h-3 w-3 mr-1" /> Clear override
                                </Button>
                              )}
                            </div>
                            <Select
                              value={perMarketOverrides[market.id]?.primaryTag || ""}
                              onValueChange={(val) => setMarketPrimaryTag(market.id, val)}
                              data-testid={`select-market-primary-tag-${market.id}`}
                            >
                              <SelectTrigger className="h-8 text-xs" data-testid={`select-market-primary-tag-trigger-${market.id}`}>
                                <SelectValue placeholder="Use default tag..." />
                              </SelectTrigger>
                              <SelectContent>
                                {PRIMARY_TAGS.map((tag) => (
                                  <SelectItem key={tag} value={tag} data-testid={`option-market-primary-${market.id}-${tag}`}>
                                    {PRIMARY_TAG_LABELS[tag]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {perMarketOverrides[market.id]?.primaryTag && (
                              <div className="space-y-3">
                                {SUB_CATEGORIES_BY_PRIMARY[perMarketOverrides[market.id].primaryTag as PrimaryTag]?.map((cat) => (
                                  <div key={cat.key}>
                                    <Label className="text-xs font-medium mb-1 block">{cat.label}</Label>
                                    <div className="flex flex-wrap gap-1">
                                      {cat.options.map((option) => {
                                        const isSelected = (perMarketOverrides[market.id]?.subTags[cat.key] || []).includes(option);
                                        return (
                                          <Badge
                                            key={option}
                                            variant={isSelected ? "default" : "outline"}
                                            className={`cursor-pointer transition-colors text-[10px] py-0.5 px-1.5 ${
                                              isSelected
                                                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                                : "hover:bg-muted"
                                            }`}
                                            onClick={() => toggleMarketSubTag(market.id, cat.key, option)}
                                            data-testid={`market-tag-${market.id}-${cat.key}-${option.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}
                                          >
                                            {isSelected && <Check className="h-2.5 w-2.5 mr-0.5" />}
                                            {option}
                                          </Badge>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {(totalSelectedTags > 0 || selectedMarketCategoryIds.length > 0) && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-1">
                {totalSelectedTags + selectedMarketCategoryIds.length} tag{totalSelectedTags + selectedMarketCategoryIds.length !== 1 ? "s" : ""} selected
              </p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(subTags).map(([key, values]) =>
                  values.map((v) => (
                    <Badge
                      key={`${key}-${v}`}
                      variant="secondary"
                      className="text-xs gap-1"
                    >
                      {v}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() => toggleSubTag(key, v)}
                      />
                    </Badge>
                  ))
                )}
                {selectedMarketCategoryIds.map((id) => {
                  const market = marketCategories.find((m) => m.id === id);
                  return market ? (
                    <Badge
                      key={`market-${id}`}
                      variant="secondary"
                      className="text-xs gap-1"
                    >
                      <MapPin className="h-3 w-3" />
                      {market.name}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() => toggleMarketCategory(id)}
                      />
                    </Badge>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={isPending} data-testid="button-cancel-tagging">
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!primaryTag || isPending}
            data-testid="button-confirm-tagging"
          >
            {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
