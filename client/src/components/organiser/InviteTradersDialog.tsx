import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Filter, X, UserPlus, Loader2 } from "lucide-react";
import type { TraderListItem } from "@shared/schema";
import type { InvitationToCopy } from "@/components/CopyInvitationsToSeriesDialog";
import { InviteFiltersPanel, emptyFilters, type TraderFilters } from "./InviteFiltersPanel";

const FALLBACK_CATEGORY_OPTIONS = [
  "Craft", "Produce", "Bakery", "Drinks", "Hot Food", "Street Food", "Desserts", "Other"
];

interface InviteTradersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  marketId: string;
  allTraders: TraderListItem[];
  uninvitedTraders: TraderListItem[];
  categoryAccessTraderIds: Set<string> | null;
  categoryAccessByTrader: Record<string, string[]>;
  onInvited: (justInvited: InvitationToCopy[]) => void;
}

export function InviteTradersDialog({
  open,
  onOpenChange,
  marketId,
  allTraders,
  uninvitedTraders,
  categoryAccessTraderIds,
  categoryAccessByTrader,
  onInvited,
}: InviteTradersDialogProps) {
  const { toast } = useToast();
  const [selectedTraders, setSelectedTraders] = useState<string[]>([]);
  const [stallNumbers, setStallNumbers] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<TraderFilters>({ ...emptyFilters });
  const [showFilters, setShowFilters] = useState(false);
  const [showAllTradersInInvite, setShowAllTradersInInvite] = useState(false);
  const [isInviting, setIsInviting] = useState(false);

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (next) {
      setShowAllTradersInInvite(false);
    } else {
      setFilters({ ...emptyFilters });
      setShowFilters(false);
      setSelectedTraders([]);
      setStallNumbers({});
    }
  };

  const traderCategories = useMemo(
    () => Array.from(new Set(allTraders.map(t => t.category).filter(Boolean))),
    [allTraders]
  );
  const categoryOptions = useMemo(
    () => traderCategories.length > 0 ? traderCategories : FALLBACK_CATEGORY_OPTIONS,
    [traderCategories]
  );

  const activeFilterCount =
    filters.categories.length +
    filters.dietaryOptions.length +
    filters.powerRequirements.length +
    filters.stallSizes.length +
    filters.qualityStandards.length +
    (filters.waterRequired !== null ? 1 : 0) +
    (filters.gasUsage !== null ? 1 : 0);

  const scopedUninvitedTraders = useMemo(() => {
    if (showAllTradersInInvite) return uninvitedTraders;
    if (!categoryAccessTraderIds) return uninvitedTraders;
    return uninvitedTraders.filter(t => categoryAccessTraderIds.has(t.id));
  }, [uninvitedTraders, categoryAccessTraderIds, showAllTradersInInvite]);

  const hiddenByScopeCount = useMemo(() => {
    if (showAllTradersInInvite || !categoryAccessTraderIds) return 0;
    return uninvitedTraders.length - scopedUninvitedTraders.length;
  }, [uninvitedTraders, scopedUninvitedTraders, categoryAccessTraderIds, showAllTradersInInvite]);

  const availableTraders = useMemo(() => scopedUninvitedTraders.filter(trader => {
    if (filters.categories.length > 0) {
      if (!filters.categories.some(c => trader.category?.toLowerCase() === c.toLowerCase())) return false;
    }
    if (filters.dietaryOptions.length > 0) {
      if (!filters.dietaryOptions.some(d => trader.dietaryOptions?.includes(d))) return false;
    }
    if (filters.powerRequirements.length > 0) {
      if (!filters.powerRequirements.includes(trader.powerRequirements || "none")) return false;
    }
    if (filters.stallSizes.length > 0) {
      if (!filters.stallSizes.includes(trader.stallSize || "")) return false;
    }
    if (filters.qualityStandards.length > 0) {
      if (!filters.qualityStandards.some(q => trader.qualityStandards?.includes(q))) return false;
    }
    if (filters.waterRequired !== null) {
      if ((trader.waterRequired ?? false) !== filters.waterRequired) return false;
    }
    if (filters.gasUsage !== null) {
      if ((trader.gasUsage ?? false) !== filters.gasUsage) return false;
    }
    return true;
  }), [scopedUninvitedTraders, filters]);

  const clearFilters = () => setFilters({ ...emptyFilters });

  const handleInviteTraders = async () => {
    if (selectedTraders.length === 0) return;
    setIsInviting(true);
    try {
      const invitePromises = selectedTraders.map(traderId =>
        fetch('/api/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId,
            marketId,
            status: 'pending',
            stallNumber: stallNumbers[traderId]
          })
        })
      );

      await Promise.all(invitePromises);

      toast({
        title: "Traders Invited",
        description: `${selectedTraders.length} trader(s) have been invited to this market.`
      });

      const justInvited: InvitationToCopy[] = selectedTraders.map(traderId => ({
        traderId,
        stallNumber: stallNumbers[traderId] || undefined,
      }));

      setSelectedTraders([]);
      setStallNumbers({});
      onOpenChange(false);
      onInvited(justInvited);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to invite traders. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="mr-2 h-4 w-4" /> Invite Traders
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Invite Traders</DialogTitle>
          <DialogDescription>
            Select traders to invite to this market. Use filters to find specific types of traders.
          </DialogDescription>
        </DialogHeader>

        <div className="border-b pb-3">
          <div className="flex items-center justify-between mb-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              data-testid="button-toggle-filters"
            >
              <Filter className="mr-2 h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">{activeFilterCount}</Badge>
              )}
            </Button>
            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
                <X className="mr-1 h-3 w-3" /> Clear all
              </Button>
            )}
          </div>

          {showFilters && (
            <InviteFiltersPanel filters={filters} setFilters={setFilters} categoryOptions={categoryOptions} />
          )}

          {activeFilterCount > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              Showing {availableTraders.length} of {scopedUninvitedTraders.length} available traders
            </p>
          )}
        </div>

        {categoryAccessTraderIds && (
          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-amber-50 border border-amber-200" data-testid="invite-scope-banner">
            <div className="text-xs text-amber-800">
              {showAllTradersInInvite ? (
                <span>Showing <strong>all {uninvitedTraders.length}</strong> uninvited trader{uninvitedTraders.length !== 1 ? 's' : ''} (across every market category).</span>
              ) : (
                <span>
                  Showing <strong>{scopedUninvitedTraders.length}</strong> trader{scopedUninvitedTraders.length !== 1 ? 's' : ''} with access to this market's category
                  {hiddenByScopeCount > 0 ? ` (${hiddenByScopeCount} hidden)` : ''}.
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 shrink-0"
              onClick={() => setShowAllTradersInInvite(v => !v)}
              data-testid="button-toggle-invite-scope"
            >
              {showAllTradersInInvite ? 'Scope to category' : 'Show all traders'}
            </Button>
          </div>
        )}

        {availableTraders.length > 0 && (() => {
          const visibleIds = availableTraders.map(t => t.id);
          const visibleSelectedCount = visibleIds.filter(id => selectedTraders.includes(id)).length;
          const allVisibleSelected = visibleSelectedCount === visibleIds.length;
          const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;
          const checkedValue: boolean | "indeterminate" = allVisibleSelected
            ? true
            : someVisibleSelected
              ? "indeterminate"
              : false;
          const setVisibleSelection = (shouldSelect: boolean) => {
            if (shouldSelect) {
              setSelectedTraders(prev => Array.from(new Set([...prev, ...visibleIds])));
            } else {
              const visibleSet = new Set(visibleIds);
              setSelectedTraders(prev => prev.filter(id => !visibleSet.has(id)));
              setStallNumbers(prev => {
                const next = { ...prev };
                visibleIds.forEach(id => { delete next[id]; });
                return next;
              });
            }
          };
          return (
            <div
              className="flex items-center gap-3 px-3 py-2 border-b"
              data-testid="row-select-all-traders"
            >
              <Checkbox
                checked={checkedValue}
                onCheckedChange={(next) => setVisibleSelection(next === true)}
                data-testid="checkbox-select-all-traders"
              />
              <Label
                className="text-sm font-medium cursor-pointer"
                onClick={() => setVisibleSelection(!allVisibleSelected)}
              >
                Select all ({visibleSelectedCount} of {visibleIds.length} selected)
              </Label>
            </div>
          );
        })()}

        <div className="max-h-[300px] overflow-y-auto space-y-2 py-2">
          {availableTraders.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              {activeFilterCount > 0 ? "No traders match the selected filters" : "No traders available to invite"}
            </p>
          ) : (
            availableTraders.map(trader => (
              <div
                key={trader.id}
                className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${
                  selectedTraders.includes(trader.id) ? 'border-primary bg-primary/5' : ''
                }`}
                onClick={() => {
                  setSelectedTraders(prev =>
                    prev.includes(trader.id)
                      ? prev.filter(id => id !== trader.id)
                      : [...prev, trader.id]
                  );
                }}
              >
                <Checkbox checked={selectedTraders.includes(trader.id)} />
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                  {trader.businessName.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm">{trader.businessName}</h4>
                  <p className="text-xs text-muted-foreground">{trader.category}</p>
                </div>
                <div className="flex flex-wrap gap-1 max-w-[220px] justify-end">
                  {categoryAccessTraderIds && (
                    categoryAccessTraderIds.has(trader.id) ? (
                      <Badge className="text-[10px] px-1.5 py-0 bg-emerald-100 text-emerald-700 border-emerald-200" data-testid={`badge-in-category-${trader.id}`}>
                        In category
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-amber-50 text-amber-700 border-amber-200" data-testid={`badge-other-category-${trader.id}`}>
                        Other category
                      </Badge>
                    )
                  )}
                  {categoryAccessByTrader[trader.id]?.length ? (
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 bg-slate-50 text-slate-700 border-slate-200"
                      title={`Has access to: ${categoryAccessByTrader[trader.id].join(', ')}`}
                      data-testid={`badge-access-categories-${trader.id}`}
                    >
                      {categoryAccessByTrader[trader.id].length === 1
                        ? categoryAccessByTrader[trader.id][0]
                        : `${categoryAccessByTrader[trader.id][0]} +${categoryAccessByTrader[trader.id].length - 1}`}
                    </Badge>
                  ) : null}
                  {trader.dietaryOptions && trader.dietaryOptions.length > 0 && (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{trader.dietaryOptions[0]}{trader.dietaryOptions.length > 1 ? ` +${trader.dietaryOptions.length - 1}` : ''}</Badge>
                  )}
                  {trader.powerRequirements && trader.powerRequirements !== "none" && (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{trader.powerRequirements}</Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {selectedTraders.length > 0 && (
          <div className="border-t pt-3 space-y-2">
            <Label className="text-sm font-medium">Assign Stall Numbers</Label>
            <div className="space-y-2 max-h-[150px] overflow-y-auto">
              {selectedTraders.map(traderId => {
                const trader = availableTraders.find(t => t.id === traderId);
                if (!trader) return null;
                return (
                  <div key={traderId} className="flex items-center gap-3" data-testid={`stall-assignment-${traderId}`}>
                    <span className="text-sm font-medium min-w-[120px] truncate">{trader.businessName}</span>
                    <Input
                      placeholder="Stall number"
                      value={stallNumbers[traderId] || ''}
                      onChange={(e) => setStallNumbers(prev => ({ ...prev, [traderId]: e.target.value }))}
                      className="flex-1"
                      data-testid={`input-stall-number-${traderId}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={handleInviteTraders}
            disabled={isInviting || selectedTraders.length === 0}
            data-testid="button-invite-traders"
          >
            {isInviting ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Inviting...</>
            ) : (
              `Invite ${selectedTraders.length} Trader(s)`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
