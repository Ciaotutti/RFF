import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { Market } from "@shared/schema";

export type EnrichedMarket = Market & {
  venueFieldSources?: Record<string, "event" | "category" | "none">;
  categoryDetails?: {
    wifiName?: string | null;
    wifiPassword?: string | null;
    wasteFacilities?: string | null;
    waterFacilities?: string | null;
    loadingBays?: string | null;
  } | null;
};

/**
 * Renders a venue-level field (wifi, facilities, loading bays). When the event has no override,
 * shows the inherited category value with a "From venue" badge and an "Override for this event"
 * action. When the event has its own value, shows the input plus a "Revert to venue default" link
 * (when a category value exists). Saves to PATCH /api/markets/:id and reports the updated market.
 */
export function VenueOverrideField({
  label,
  field,
  eventValue,
  categoryValue,
  source,
  multiline,
  marketId,
  onSaved,
  icon,
}: {
  label: string;
  field: string;
  eventValue: string | null | undefined;
  categoryValue: string | null | undefined;
  source: "event" | "category" | "none" | undefined;
  multiline?: boolean;
  marketId: string;
  onSaved: (updated: EnrichedMarket) => void;
  icon?: React.ReactNode;
}) {
  const { toast } = useToast();
  const [overriding, setOverriding] = useState<boolean>(source === "event");
  const [draft, setDraft] = useState<string>(eventValue || "");

  useEffect(() => {
    setOverriding(source === "event");
    setDraft(eventValue || "");
  }, [source, eventValue, marketId]);

  const patch = async (newValue: string | null, successMsg: string) => {
    const res = await fetch(`/api/markets/${marketId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: newValue }),
    });
    if (!res.ok) {
      toast({ title: `Failed to update ${label}`, variant: "destructive" });
      return;
    }
    const refresh = await fetch(`/api/markets/${marketId}`);
    if (refresh.ok) onSaved(await refresh.json());
    toast({ title: successMsg });
  };

  const Field = multiline ? Textarea : Input;
  const inheritedDisplay = (categoryValue && categoryValue !== "")
    ? categoryValue
    : "Not set on the venue";

  if (!overriding) {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <Label className="flex items-center gap-1">{icon}{label}</Label>
          <Badge variant="secondary" className="text-xs" data-testid={`badge-inherited-${field}`}>From venue</Badge>
        </div>
        <div className="text-sm rounded-md border bg-muted/40 px-3 py-2 whitespace-pre-line min-h-[2.25rem]" data-testid={`text-inherited-${field}`}>
          {inheritedDisplay}
        </div>
        <button
          type="button"
          className="text-xs text-primary hover:underline"
          onClick={() => { setOverriding(true); setDraft(""); }}
          data-testid={`button-override-${field}`}
        >
          Override for this event only
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label className="flex items-center gap-1">{icon}{label}</Label>
        <Badge variant="outline" className="text-xs">Event override</Badge>
      </div>
      <Field
        value={draft}
        onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value)}
        placeholder={categoryValue ? `Venue default: ${categoryValue}` : `Set ${label.toLowerCase()}`}
        data-testid={`input-override-${field}`}
        onBlur={async () => {
          const newVal = draft.trim() ? draft : null;
          if ((newVal || "") === (eventValue || "")) return;
          await patch(newVal, `${label} updated for this event`);
        }}
      />
      {categoryValue && (
        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          onClick={async () => {
            await patch(null, `${label} reverted to venue default`);
            setOverriding(false);
            setDraft("");
          }}
          data-testid={`button-revert-${field}`}
        >
          Revert to venue default
        </button>
      )}
    </div>
  );
}
