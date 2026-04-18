import { useState, useEffect, useMemo } from "react";
import { Link, useRoute } from "wouter";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Calendar, MapPin, ArrowLeft, Save, Trash2, Loader2 } from "lucide-react";
import type { Market, TraderListItem, TraderMarketInvitation, MarketDocument } from "@shared/schema";
import { ApplyToSeriesDialog } from "@/components/ApplyToSeriesDialog";
import { CopyInvitationsToSeriesDialog, type InvitationToCopy } from "@/components/CopyInvitationsToSeriesDialog";
import { type EnrichedMarket } from "@/components/organiser/VenueOverrideField";
import { MarketDocumentsCard } from "@/components/organiser/MarketDocumentsCard";
import { InviteTradersDialog } from "@/components/organiser/InviteTradersDialog";
import { TraderBookingsList } from "@/components/organiser/TraderBookingsList";
import { MarketDetailsTab } from "@/components/organiser/MarketDetailsTab";

export default function ManageMarket() {
  const [, params] = useRoute("/organiser/market/:id");
  const id = params?.id;
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);

  const [market, setMarket] = useState<Market | null>(null);
  const [capacityValue, setCapacityValue] = useState<string>('');
  const [allTraders, setAllTraders] = useState<TraderListItem[]>([]);
  const [invitations, setInvitations] = useState<TraderMarketInvitation[]>([]);
  const [marketDocs, setMarketDocs] = useState<MarketDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingMarketInfo, setIsSavingMarketInfo] = useState(false);
  const [marketName, setMarketName] = useState<string>("");
  const [marketDate, setMarketDate] = useState<string>("");
  const [marketEndDate, setMarketEndDate] = useState<string>("");
  const [marketStartTime, setMarketStartTime] = useState<string>("");
  const [marketEndTime, setMarketEndTime] = useState<string>("");
  const [marketLocation, setMarketLocation] = useState<string>("");
  const [marketDescription, setMarketDescription] = useState<string>("");
  // Trader IDs that have explicit access to this market's category. The
  // invite dialog scopes to these by default to stop the organiser from
  // accidentally inviting traders from other markets' categories.
  const [categoryAccessTraderIds, setCategoryAccessTraderIds] = useState<Set<string> | null>(null);
  // Map of trader id -> sorted list of category names this trader has access
  // to. Used to surface the actual categories on each row in the invite
  // dialog (in addition to the simple "in / outside this market's category"
  // status badge).
  const [categoryAccessByTrader, setCategoryAccessByTrader] = useState<Record<string, string[]>>({});

  // Series-aware "Apply to other events?" prompt state
  const [seriesPromptOpen, setSeriesPromptOpen] = useState(false);
  const [seriesPromptFields, setSeriesPromptFields] = useState<Record<string, string | null | undefined>>({});
  const [seriesPromptLabels, setSeriesPromptLabels] = useState<Record<string, string>>({});
  const [seriesBookingsPromptOpen, setSeriesBookingsPromptOpen] = useState(false);
  const [seriesBookingsToCopy, setSeriesBookingsToCopy] = useState<InvitationToCopy[]>([]);

  const enrichedMarket = market as EnrichedMarket | null;

  // PATCH /api/markets/:id only returns plain market columns; it does NOT compute
  // venueFieldSources or categoryDetails. Always refetch after a save so the
  // inheritance UI keeps its enriched context.
  async function refetchMarket(): Promise<EnrichedMarket | null> {
    const r = await fetch(`/api/markets/${id}`);
    if (!r.ok) return null;
    const data = (await r.json()) as EnrichedMarket;
    setMarket(data);
    return data;
  }

  function maybeAskSeries(
    fields: Record<string, string | null | undefined>,
    labels: Record<string, string>,
  ) {
    if (!enrichedMarket?.seriesId) return;
    const cleaned = Object.fromEntries(Object.entries(fields).filter(([_, v]) => v !== undefined));
    if (Object.keys(cleaned).length === 0) return;
    setSeriesPromptFields(cleaned);
    setSeriesPromptLabels(labels);
    setSeriesPromptOpen(true);
  }

  useEffect(() => {
    if (id) {
      fetchData();
    } else {
      setIsLoading(false);
    }
  }, [id]);

  const fetchData = async () => {
    try {
      const [marketRes, tradersRes, invitationsRes, docsRes] = await Promise.all([
        fetch(`/api/markets/${id}`),
        fetch('/api/traders'),
        fetch(`/api/invitations/market/${id}`),
        fetch(`/api/markets/${id}/documents`)
      ]);

      let marketData: Market | null = null;
      if (marketRes.ok) {
        const m: Market = await marketRes.json();
        marketData = m;
        setMarket(m);
        setCapacityValue(String(m.capacity || ''));
        setMarketName(m.name || "");
        setMarketDate(m.date || "");
        setMarketEndDate(m.endDate || "");
        setMarketStartTime(m.startTime || "");
        setMarketEndTime(m.endTime || "");
        setMarketLocation(m.location || "");
        setMarketDescription(m.description || "");
      }
      if (tradersRes.ok) setAllTraders(await tradersRes.json());
      if (invitationsRes.ok) setInvitations(await invitationsRes.json());
      if (docsRes.ok) setMarketDocs(await docsRes.json());

      // Load the category-access list for this market's category so the
      // Invite Traders dialog can scope by default. If the market has no
      // category we leave the set as `null` (meaning "no scoping available").
      // Reset to null first so navigating between markets in the same
      // component lifecycle doesn't leak stale scope data.
      setCategoryAccessTraderIds(null);
      setCategoryAccessByTrader({});
      const categoryId = marketData?.categoryId;
      if (categoryId) {
        try {
          const accessRes = await fetch(`/api/category-access/category/${categoryId}`, { credentials: 'include' });
          if (accessRes.ok) {
            const accessRows: { traderId: string }[] = await accessRes.json();
            setCategoryAccessTraderIds(new Set(accessRows.map(a => a.traderId)));
          }
        } catch (err) {
          console.warn('Failed to load category access for invite scoping', err);
        }
      }
      // Build a per-trader category-name list so each row in the invite
      // dialog can show which categories the trader actually has access to.
      try {
        const [allAccessRes, allCatsRes] = await Promise.all([
          fetch('/api/category-access', { credentials: 'include' }),
          fetch('/api/market-categories', { credentials: 'include' }),
        ]);
        if (allAccessRes.ok && allCatsRes.ok) {
          const allAccess: { traderId: string; categoryId: string }[] = await allAccessRes.json();
          const allCats: { id: string; name: string }[] = await allCatsRes.json();
          const nameById = new Map(allCats.map(c => [c.id, c.name]));
          const byTrader: Record<string, string[]> = {};
          for (const a of allAccess) {
            const name = nameById.get(a.categoryId);
            if (!name) continue;
            (byTrader[a.traderId] ||= []).push(name);
          }
          for (const t of Object.keys(byTrader)) byTrader[t].sort();
          setCategoryAccessByTrader(byTrader);
        }
      } catch (err) {
        console.warn('Failed to load per-trader category access', err);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const invitedTraderIds = useMemo(() => invitations.map(inv => inv.traderId), [invitations]);
  const uninvitedTraders = useMemo(() => allTraders.filter(t => !invitedTraderIds.includes(t.id)), [allTraders, invitedTraderIds]);
  const invitedTraders = useMemo(() => allTraders.filter(t => invitedTraderIds.includes(t.id)), [allTraders, invitedTraderIds]);

  const handleSaveMarketInfo = async () => {
    if (!id) return;

    if (!marketName.trim() || !marketDate || !marketEndDate || !marketStartTime || !marketEndTime || !marketLocation.trim()) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields (name, start date, end date, start time, end time, location).",
        variant: "destructive"
      });
      return;
    }

    setIsSavingMarketInfo(true);

    try {
      const response = await fetch(`/api/markets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: marketName,
          date: marketDate,
          endDate: marketEndDate || undefined,
          startTime: marketStartTime,
          endTime: marketEndTime,
          location: marketLocation,
          description: marketDescription,
        })
      });

      if (response.ok) {
        const updatedMarket = await response.json();
        const previous = enrichedMarket;
        // Refetch so we keep enriched venueFieldSources/categoryDetails alongside the new fields.
        const refreshed = (await refetchMarket()) ?? updatedMarket;
        setMarketName(refreshed.name || "");
        setMarketDate(refreshed.date || "");
        setMarketEndDate(refreshed.endDate || "");
        setMarketStartTime(refreshed.startTime || "");
        setMarketEndTime(refreshed.endTime || "");
        setMarketLocation(updatedMarket.location || "");
        setMarketDescription(updatedMarket.description || "");
        toast({ title: "Changes Saved", description: "Market information has been updated." });
        // Series-aware prompt: only include fields that actually changed against the previous market.
        const changed: Record<string, string | null | undefined> = {};
        const labels: Record<string, string> = {};
        if (previous && previous.name !== updatedMarket.name) { changed.name = updatedMarket.name; labels.name = "name"; }
        if (previous && previous.description !== updatedMarket.description) { changed.description = updatedMarket.description || ""; labels.description = "description"; }
        if (previous && previous.location !== updatedMarket.location) { changed.location = updatedMarket.location; labels.location = "location"; }
        if (previous && previous.startTime !== updatedMarket.startTime) { changed.startTime = updatedMarket.startTime; labels.startTime = "start time"; }
        if (previous && previous.endTime !== updatedMarket.endTime) { changed.endTime = updatedMarket.endTime; labels.endTime = "end time"; }
        maybeAskSeries(changed, labels);
      } else {
        throw new Error('Failed to save market info');
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save changes. Please try again.", variant: "destructive" });
    } finally {
      setIsSavingMarketInfo(false);
    }
  };

  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </OrganiserLayout>
    );
  }

  if (!market) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold">Market not found</h2>
          <Link href="/organiser/events">
            <Button variant="outline" className="mt-4">Back to Events</Button>
          </Link>
        </div>
      </OrganiserLayout>
    );
  }

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/organiser/events">
            <Button variant="ghost" size="icon" aria-label="Go back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif font-bold text-foreground">{market.name}</h1>
              <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'}>
                {market.status}
              </Badge>
            </div>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <Calendar className="h-4 w-4" /> {market.date}
              <span className="text-slate-300">|</span>
              <MapPin className="h-4 w-4" /> {market.location}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Cancel Event
            </Button>
            <Button onClick={handleSaveMarketInfo} disabled={isSavingMarketInfo}>
              {isSavingMarketInfo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Save Changes
            </Button>
          </div>
        </div>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
            <TabsTrigger
              value="details"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Event Details
            </TabsTrigger>
            <TabsTrigger
              value="traders"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Traders & Allocations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6 pt-6">
            <MarketDetailsTab
              market={market}
              marketId={id!}
              enrichedMarket={enrichedMarket}
              invitations={invitations}
              capacityValue={capacityValue}
              setCapacityValue={setCapacityValue}
              marketName={marketName}
              setMarketName={setMarketName}
              marketDate={marketDate}
              setMarketDate={setMarketDate}
              marketEndDate={marketEndDate}
              setMarketEndDate={setMarketEndDate}
              marketStartTime={marketStartTime}
              setMarketStartTime={setMarketStartTime}
              marketEndTime={marketEndTime}
              setMarketEndTime={setMarketEndTime}
              marketLocation={marketLocation}
              setMarketLocation={setMarketLocation}
              marketDescription={marketDescription}
              setMarketDescription={setMarketDescription}
              setMarket={setMarket}
              refetchMarket={refetchMarket}
              maybeAskSeries={maybeAskSeries}
            />
            {enrichedMarket && enrichedMarket.seriesId && (
              <>
                <ApplyToSeriesDialog
                  open={seriesPromptOpen}
                  onOpenChange={setSeriesPromptOpen}
                  sourceMarketId={market.id}
                  changedFields={seriesPromptFields}
                  fieldLabels={seriesPromptLabels}
                />
                <CopyInvitationsToSeriesDialog
                  open={seriesBookingsPromptOpen}
                  onOpenChange={setSeriesBookingsPromptOpen}
                  sourceMarketId={market.id}
                  invitations={seriesBookingsToCopy}
                />
              </>
            )}

            <MarketDocumentsCard
              marketId={id!}
              marketDocs={marketDocs}
              setMarketDocs={setMarketDocs}
            />
          </TabsContent>

          <TabsContent value="traders" className="space-y-6 pt-6">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle>Trader Bookings</CardTitle>
                  <CardDescription>Manage approvals and rejections for this event.</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm">Download List</Button>
                  <InviteTradersDialog
                    open={inviteOpen}
                    onOpenChange={setInviteOpen}
                    marketId={id!}
                    allTraders={allTraders}
                    uninvitedTraders={uninvitedTraders}
                    categoryAccessTraderIds={categoryAccessTraderIds}
                    categoryAccessByTrader={categoryAccessByTrader}
                    onInvited={(justInvited) => {
                      fetchData();
                      if (enrichedMarket?.seriesId && justInvited.length > 0) {
                        setSeriesBookingsToCopy(justInvited);
                        setSeriesBookingsPromptOpen(true);
                      }
                    }}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <TraderBookingsList invitedTraders={invitedTraders} invitations={invitations} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </OrganiserLayout>
  );
}
