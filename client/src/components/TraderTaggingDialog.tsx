import { useState, useCallback, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Check, X, Tag, Loader2 } from "lucide-react";
import {
  PRIMARY_TAGS,
  PRIMARY_TAG_LABELS,
  SUB_CATEGORIES_BY_PRIMARY,
  type PrimaryTag,
  type TraderSubTags,
} from "@shared/tagConstants";

interface TraderTaggingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  traderName: string;
  actionLabel: string;
  onConfirm: (primaryTag: PrimaryTag, subTags: TraderSubTags) => void;
  isPending?: boolean;
  initialPrimaryTag?: string | null;
  initialSubTags?: string | null;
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
}: TraderTaggingDialogProps) {
  const [primaryTag, setPrimaryTag] = useState<PrimaryTag | "">("");
  const [subTags, setSubTags] = useState<TraderSubTags>({});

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
    }
  }, [open, initialPrimaryTag, initialSubTags]);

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

  const handleConfirm = () => {
    if (!primaryTag) return;
    onConfirm(primaryTag, subTags);
  };

  const handleClose = () => {
    setPrimaryTag("");
    setSubTags({});
    onOpenChange(false);
  };

  const subCategories = primaryTag ? SUB_CATEGORIES_BY_PRIMARY[primaryTag] : [];

  const totalSelectedTags = Object.values(subTags).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Tag Trader
          </DialogTitle>
          <DialogDescription>
            Assign tags to <span className="font-semibold">{traderName}</span> before {actionLabel.toLowerCase()}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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
              <ScrollArea className="max-h-[50vh] pr-4">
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
              </ScrollArea>
            </>
          )}

          {totalSelectedTags > 0 && (
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground mb-1">
                {totalSelectedTags} tag{totalSelectedTags !== 1 ? "s" : ""} selected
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
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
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
