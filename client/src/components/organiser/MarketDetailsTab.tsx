import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/ui/date-picker";
import { useToast } from "@/hooks/use-toast";
import { Wifi, Phone, Droplets } from "lucide-react";
import type { Market, TraderMarketInvitation } from "@shared/schema";
import { VenueOverrideField, type EnrichedMarket } from "@/components/organiser/VenueOverrideField";

interface MarketDetailsTabProps {
  market: Market;
  marketId: string;
  enrichedMarket: EnrichedMarket | null;
  invitations: TraderMarketInvitation[];
  capacityValue: string;
  setCapacityValue: (val: string) => void;
  marketName: string;
  setMarketName: (v: string) => void;
  marketDate: string;
  setMarketDate: (v: string) => void;
  marketEndDate: string;
  setMarketEndDate: (v: string) => void;
  marketStartTime: string;
  setMarketStartTime: (v: string) => void;
  marketEndTime: string;
  setMarketEndTime: (v: string) => void;
  marketLocation: string;
  setMarketLocation: (v: string) => void;
  marketDescription: string;
  setMarketDescription: (v: string) => void;
  setMarket: (m: EnrichedMarket) => void;
  refetchMarket: () => Promise<EnrichedMarket | null>;
  maybeAskSeries: (
    fields: Record<string, string | null | undefined>,
    labels: Record<string, string>,
  ) => void;
}

export function MarketDetailsTab(props: MarketDetailsTabProps) {
  const {
    market, marketId, enrichedMarket, invitations,
    capacityValue, setCapacityValue,
    marketName, setMarketName,
    marketDate, setMarketDate,
    marketEndDate, setMarketEndDate,
    marketStartTime, setMarketStartTime,
    marketEndTime, setMarketEndTime,
    marketLocation, setMarketLocation,
    marketDescription, setMarketDescription,
    setMarket, refetchMarket, maybeAskSeries,
  } = props;
  const { toast } = useToast();

  const venueSources: Record<string, "event" | "category" | "none"> = enrichedMarket?.venueFieldSources || {};
  const categoryDetails = enrichedMarket?.categoryDetails ?? null;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Market Information</CardTitle>
            <CardDescription>Basic details about this market event.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Event Name</Label>
              <Input data-testid="input-market-name" value={marketName} onChange={(e) => setMarketName(e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <DatePicker data-testid="input-market-date" value={marketDate} onChange={(e) => setMarketDate(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <DatePicker data-testid="input-market-end-date" value={marketEndDate} onChange={(e) => setMarketEndDate(e.target.value)} required />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input data-testid="input-market-start-time" type="time" value={marketStartTime} onChange={(e) => setMarketStartTime(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input data-testid="input-market-end-time" type="time" value={marketEndTime} onChange={(e) => setMarketEndTime(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Location / Address</Label>
              <Input data-testid="input-market-location" value={marketLocation} onChange={(e) => setMarketLocation(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Description / Bio</Label>
              <Textarea
                data-testid="input-market-description"
                className="min-h-[120px]"
                value={marketDescription}
                onChange={(e) => setMarketDescription(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">This description will be visible to traders and on the public page.</p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Capacity</CardTitle>
              <CardDescription>Manage stall availability.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Total Stalls</Label>
                <Input
                  type="number"
                  value={capacityValue}
                  data-testid="input-manage-capacity"
                  onChange={(e) => setCapacityValue(e.target.value)}
                  onBlur={(e) => {
                    const val = e.target.value;
                    if (val && val !== String(market.capacity)) {
                      fetch(`/api/markets/${marketId}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ capacity: val })
                      }).then(res => {
                        if (!res.ok) throw new Error("Failed to update");
                        return res.json();
                      }).then(async updated => {
                        const refreshed = (await refetchMarket()) ?? updated;
                        setCapacityValue(String(refreshed.capacity || ''));
                        toast({ title: "Capacity updated" });
                        maybeAskSeries({ capacity: val }, { capacity: "capacity" });
                      }).catch(() => {
                        toast({ title: "Failed to update capacity", variant: "destructive" });
                      });
                    }
                  }}
                />
              </div>

              <div className="pt-2">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Current Occupancy</span>
                  <span className="font-medium" data-testid="text-occupancy">{invitations.length} / {capacityValue || market.capacity}</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${(invitations.length / parseInt(capacityValue || market.capacity || '50')) * 100}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Droplets className="h-4 w-4" /> Facilities</CardTitle>
            <CardDescription>Inherited from the venue. Override only if this event differs.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <VenueOverrideField
              label="Waste Facilities"
              field="wasteFacilities"
              eventValue={market.wasteFacilities}
              categoryValue={categoryDetails?.wasteFacilities}
              source={venueSources.wasteFacilities}
              multiline
              marketId={marketId}
              onSaved={(updated) => setMarket(updated)}
            />
            <VenueOverrideField
              label="Water Facilities"
              field="waterFacilities"
              eventValue={market.waterFacilities}
              categoryValue={categoryDetails?.waterFacilities}
              source={venueSources.waterFacilities}
              multiline
              marketId={marketId}
              onSaved={(updated) => setMarket(updated)}
            />
            <VenueOverrideField
              label="Loading Bays"
              field="loadingBays"
              eventValue={market.loadingBays}
              categoryValue={categoryDetails?.loadingBays}
              source={venueSources.loadingBays}
              multiline
              marketId={marketId}
              onSaved={(updated) => setMarket(updated)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Phone className="h-4 w-4" /> Contact & Wi-Fi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Key Contact Details</Label>
              <Textarea
                defaultValue={market.keyContactDetails || ''}
                placeholder="Names, phone numbers, roles..."
                data-testid="input-manage-contacts"
                onBlur={(e) => {
                  const val = e.target.value || null;
                  if (val === (market.keyContactDetails || null)) return;
                  fetch(`/api/markets/${marketId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ keyContactDetails: val })
                  }).then(r => r.ok ? r.json() : null).then(async updated => {
                    if (updated) {
                      await refetchMarket();
                      maybeAskSeries({ keyContactDetails: val }, { keyContactDetails: "key contact details" });
                    }
                  });
                }}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <VenueOverrideField
                label="Wi-Fi Name"
                field="wifiName"
                eventValue={market.wifiName}
                categoryValue={categoryDetails?.wifiName}
                source={venueSources.wifiName}
                marketId={marketId}
                onSaved={(updated) => setMarket(updated)}
                icon={<Wifi className="h-3 w-3" />}
              />
              <VenueOverrideField
                label="Wi-Fi Password"
                field="wifiPassword"
                eventValue={market.wifiPassword}
                categoryValue={categoryDetails?.wifiPassword}
                source={venueSources.wifiPassword}
                marketId={marketId}
                onSaved={(updated) => setMarket(updated)}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
