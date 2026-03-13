import { useState, useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Check, X, Tag, Loader2, MapPin } from "lucide-react";
import {
  PRIMARY_TAGS,
  PRIMARY_TAG_LABELS,
  SUB_CATEGORIES_BY_PRIMARY,
  type PrimaryTag,
  type TraderSubTags,
} from "@shared/tagConstants";
import type { MarketCategory } from "@shared/schema";

interface TraderTaggingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  traderName: string;
  actionLabel: string;
  onConfirm: (primaryTag: PrimaryTag, subTags: TraderSubTags, marketCategoryIds: string[]) => void;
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
    setSelectedMarketCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }, []);

  const handleConfirm = () => {
    if (!primaryTag) return;
    onConfirm(primaryTag, subTags, selectedMarketCategoryIds);
  };

  const handleClose = () => {
    setPrimaryTag("");
    setSubTags({});
    setSelectedMarketCategoryIds([]);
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
            <Label className="text-sm font-medium mb-2 block">Primary Tag</Label>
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
                <div className="flex flex-wrap gap-2">
                  {marketCategories.map((market) => {
                    const isSelected = selectedMarketCategoryIds.includes(market.id);
                    return (
                      <Badge
                        key={market.id}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer transition-colors text-xs py-1 px-2.5 ${
                          isSelected
                            ? "bg-primary text-primary-foreground hover:bg-primary/90"
                            : "hover:bg-muted"
                        }`}
                        onClick={() => toggleMarketCategory(market.id)}
                        data-testid={`market-tag-${market.id}`}
                      >
                        {isSelected && <Check className="h-3 w-3 mr-1" />}
                        {market.name}
                      </Badge>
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
