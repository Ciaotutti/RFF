import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type SeriesPeer = { id: string; name: string; date: string; endDate: string | null; status: string };
type SeriesPeers = { seriesId: string | null; upcoming: SeriesPeer[]; past: SeriesPeer[] };

export type InvitationToCopy = { traderId: string; stallNumber?: string };

/**
 * Prompts the user "Also book these traders into the rest of this series?" after
 * they invite/assign one or more traders to a series event. Reuses the same UX
 * shape as ApplyToSeriesDialog (upcoming default-checked, past default-unchecked)
 * but posts to /api/markets/:id/copy-invitation-to-series for each invited trader,
 * which reuses the standard booking pathway (notifications + activity log + skip
 * peers where the trader is already booked).
 */
export function CopyInvitationsToSeriesDialog({
  open,
  onOpenChange,
  sourceMarketId,
  invitations,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceMarketId: string;
  invitations: InvitationToCopy[];
}) {
  const { toast } = useToast();
  const [peers, setPeers] = useState<SeriesPeers | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsLoading(true);
    fetch(`/api/markets/${sourceMarketId}/series-peers`)
      .then(r => r.ok ? r.json() : { seriesId: null, upcoming: [], past: [] })
      .then((data: SeriesPeers) => {
        if (cancelled) return;
        setPeers(data);
        setSelected(new Set(data.upcoming.map(p => p.id)));
      })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [open, sourceMarketId]);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleApply = async () => {
    if (selected.size === 0 || invitations.length === 0) {
      onOpenChange(false);
      return;
    }
    setIsApplying(true);
    try {
      const targetMarketIds = Array.from(selected);
      let totalCreated = 0;
      let totalSkipped = 0;
      for (const inv of invitations) {
        const res = await fetch(`/api/markets/${sourceMarketId}/copy-invitation-to-series`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            traderId: inv.traderId,
            stallNumber: inv.stallNumber,
            targetMarketIds,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to copy bookings to series");
        }
        const result = await res.json();
        totalCreated += result.createdCount || 0;
        totalSkipped += result.skippedCount || 0;
      }
      toast({
        title: "Series Bookings Created",
        description: `Created ${totalCreated} booking(s)${totalSkipped > 0 ? `; skipped ${totalSkipped} already-booked` : ""}.`,
      });
      onOpenChange(false);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to copy bookings to series";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setIsApplying(false);
    }
  };

  const totalPeers = (peers?.upcoming.length || 0) + (peers?.past.length || 0);
  const traderCount = invitations.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto" data-testid="dialog-copy-invitations-to-series">
        <DialogHeader>
          <DialogTitle>Also book {traderCount === 1 ? "this trader" : `these ${traderCount} traders`} into the rest of this series?</DialogTitle>
          <DialogDescription>
            Pick which other events in the same series should get the same booking. Upcoming events are
            selected by default; past events are not. Peers where the trader is already booked are skipped.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : totalPeers === 0 ? (
          <p className="text-sm text-muted-foreground py-4">No other events in this series.</p>
        ) : (
          <div className="space-y-4">
            {peers!.upcoming.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold">Upcoming events ({peers!.upcoming.length})</h4>
                  <Button
                    type="button" variant="ghost" size="sm"
                    onClick={() => {
                      const allUpcoming = peers!.upcoming.map(p => p.id);
                      const allSelected = allUpcoming.every(id => selected.has(id));
                      setSelected(prev => {
                        const next = new Set(prev);
                        if (allSelected) allUpcoming.forEach(id => next.delete(id));
                        else allUpcoming.forEach(id => next.add(id));
                        return next;
                      });
                    }}
                    data-testid="button-toggle-all-upcoming-bookings"
                  >
                    Toggle all
                  </Button>
                </div>
                <div className="space-y-1">
                  {peers!.upcoming.map(p => (
                    <label
                      key={p.id}
                      className="flex items-center gap-3 p-2 rounded-md border hover:bg-muted/50 cursor-pointer"
                      data-testid={`row-series-booking-peer-${p.id}`}
                    >
                      <Checkbox
                        checked={selected.has(p.id)}
                        onCheckedChange={() => toggle(p.id)}
                        data-testid={`checkbox-series-booking-peer-${p.id}`}
                      />
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm flex-1">{p.name}</span>
                      <span className="text-xs text-muted-foreground">{p.date}{p.endDate && p.endDate !== p.date ? ` – ${p.endDate}` : ""}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {peers!.past.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2">Past events ({peers!.past.length})</h4>
                <div className="space-y-1">
                  {peers!.past.map(p => (
                    <label
                      key={p.id}
                      className="flex items-center gap-3 p-2 rounded-md border hover:bg-muted/50 cursor-pointer opacity-75"
                      data-testid={`row-series-booking-peer-${p.id}`}
                    >
                      <Checkbox
                        checked={selected.has(p.id)}
                        onCheckedChange={() => toggle(p.id)}
                        data-testid={`checkbox-series-booking-peer-${p.id}`}
                      />
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm flex-1">{p.name}</span>
                      <span className="text-xs text-muted-foreground">{p.date}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-skip-series-bookings">
            Just this event
          </Button>
          <Button onClick={handleApply} disabled={isApplying || selected.size === 0 || totalPeers === 0} data-testid="button-confirm-series-bookings">
            {isApplying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Apply to {selected.size} event{selected.size === 1 ? "" : "s"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
