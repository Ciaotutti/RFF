import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { MapPin } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MarketCategory } from "@shared/schema";

interface ImportConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  writableRowCount: number;
  dispositionCounts: { create: number; createReview: number; matchExisting: number; cannotProcess: number };
  onContinue: () => void;
}

export function ImportConfirmDialog({
  open,
  onOpenChange,
  writableRowCount,
  dispositionCounts,
  onContinue,
}: ImportConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle data-testid="confirm-import-title">Confirm Import</DialogTitle>
          <DialogDescription>
            You are about to process <strong>{writableRowCount}</strong> row{writableRowCount !== 1 ? "s" : ""}:
            {dispositionCounts.create > 0 && ` ${dispositionCounts.create} new`}
            {dispositionCounts.createReview > 0 && `, ${dispositionCounts.createReview} new (needs review)`}
            {dispositionCounts.matchExisting > 0 && `, ${dispositionCounts.matchExisting} existing trader${dispositionCounts.matchExisting !== 1 ? 's' : ''} (grant access)`}
            {dispositionCounts.cannotProcess > 0 && `. ${dispositionCounts.cannotProcess} unprocessable row${dispositionCounts.cannotProcess !== 1 ? 's' : ''} will be skipped.`}
            <br /><br />
            New traders are created as <strong>Active</strong>. They must be added to a market before they can be invited.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-import">
            Cancel
          </Button>
          <Button onClick={onContinue} data-testid="button-confirm-import-dialog">
            Continue ({writableRowCount} row{writableRowCount !== 1 ? "s" : ""})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ImportMarketAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  writableRowCount: number;
  marketCategories: MarketCategory[];
  selectedMarketCategoryIds: string[];
  toggleMarketCategory: (categoryId: string) => void;
  onConfirm: (categoryIds: string[]) => void;
}

export function ImportMarketAccessDialog({
  open,
  onOpenChange,
  writableRowCount,
  marketCategories,
  selectedMarketCategoryIds,
  toggleMarketCategory,
  onConfirm,
}: ImportMarketAccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="market-access-title">
            <MapPin className="h-5 w-5" />
            Which markets should these traders have access to?
          </DialogTitle>
          <DialogDescription>
            Select one or more market categories to grant access for all {writableRowCount} imported trader{writableRowCount !== 1 ? "s" : ""}. You can skip this step if you prefer to set market access later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[40vh] overflow-y-auto py-2">
          {marketCategories.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No market categories available.</p>
          ) : (
            marketCategories.map((market) => {
              const isSelected = selectedMarketCategoryIds.includes(market.id);
              return (
                <div
                  key={market.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    isSelected ? "bg-primary/5 border-primary" : "hover:bg-muted/50"
                  }`}
                  onClick={() => toggleMarketCategory(market.id)}
                  data-testid={`market-access-option-${market.id}`}
                >
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => {}}
                    className="pointer-events-none"
                    data-testid={`market-access-checkbox-${market.id}`}
                  />
                  <Label className="cursor-pointer flex items-center gap-2 flex-1">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    {market.name}
                  </Label>
                </div>
              );
            })
          )}
        </div>

        {selectedMarketCategoryIds.length > 0 && (
          <p className="text-xs text-muted-foreground" data-testid="market-access-count">
            {selectedMarketCategoryIds.length} market{selectedMarketCategoryIds.length !== 1 ? "s" : ""} selected
          </p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onConfirm([])}
            data-testid="button-skip-market-access"
          >
            Skip
          </Button>
          <Button onClick={() => onConfirm(selectedMarketCategoryIds)} data-testid="button-confirm-market-access">
            {selectedMarketCategoryIds.length > 0
              ? `Import with ${selectedMarketCategoryIds.length} Market${selectedMarketCategoryIds.length !== 1 ? "s" : ""}`
              : `Import without Market Access`
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
