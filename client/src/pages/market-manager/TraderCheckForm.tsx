import { useState, useEffect } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, ArrowLeft, Save, SendHorizonal } from "lucide-react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Trader, TraderCheck } from "@shared/schema";

interface CheckItem {
  checkId: string;
  category: string;
  label: string;
  response: "yes" | "no" | "na" | null;
  notes: string;
}

const CHECKLIST_TEMPLATE: { category: string; items: string[] }[] = [
  {
    category: "General",
    items: [
      "Correct Food Allergies Signage is displayed (Allergen Matrix or 'Please Ask for information on Allergens' sign)",
      "First Aid kit onsite (blue plasters & burns kit) — required if utilising knives or open flames",
      "Floor matting is installed within the stall (all hot food traders)",
      "Safe distance and protection from customers and cooking equipment (open flame, heat sources, hot liquids). Warning signs used where applicable",
      "RFF Policy maintained (approved food offer / no artificial drinks / biodegradable or compostable packaging & cutlery)",
      "Aprons / Protective Clothing — clean at start of each day, used only for food handling, disposable or cloth (required for all traders handling open food)",
      "Sneeze Guards / Food Covers — clear acrylic or glass sneeze guards, lidded containers or display cases for all open ready-to-eat food",
    ],
  },
  {
    category: "Food Hygiene / Food Safety",
    items: [
      "Fridge Temperature Checks — cold boxes/fridges maintained between 1–8°C (1–5°C good practice), records made at least 2x per day",
      "Freezer Temperature Checks — freezers maintained at -18°C minimum, records made at least 2x per day",
      "Cooked Food — temperature sheets reviewed, checks recorded every 1.5–2h or per batch, 73°C internal temp (or 70°C held for 2+ mins)",
      "Hot Holding — temperature sheets reviewed, checks recorded 3x per day, food held above +63°C, discarded after 2h period",
    ],
  },
  {
    category: "High-Risk Food Traders",
    items: [
      "Dedicated hand-wash sink available",
      "Hot water available at hand-wash station",
      "Handwash soap available at hand-wash station",
    ],
  },
  {
    category: "Gas",
    items: [
      "Correct fire extinguisher for GAS (min 6kg Powder)",
      "Gas fittings/connections — pipes attached with crimps NOT jubilee clips",
      "Gas pipes in good condition — not worn, cracked, holes or DIY repairs (e.g. tape)",
      "Appropriate spanners onsite",
      "Gas check sprays onsite",
      "Gas bottle on flat firm ground",
      "Gas bottle 1m or more away from ignition sources/appliances",
    ],
  },
  {
    category: "Electrical Equipment",
    items: [
      "Correct fire extinguisher for ELECTRICS (min 2kg CO2/Powder)",
      "All electrical equipment is PAT tested (check for PAT sticker, unless appliance less than one year old)",
      "No exposed cabling (coloured insulation/copper wire) — TURN OFF POWER if exposed copper wire found",
      "Setup is fit for purpose — no excessive level of equipment (e.g. 6000W fryer in 3000W rated plug is NOT acceptable)",
    ],
  },
  {
    category: "Fire Fighting Equipment",
    items: [
      "Electrical Appliances — min 2kg CO2/Powder extinguisher present",
      "Gas Appliances — min 6kg Powder extinguisher present",
      "Oil Appliances / Fryers — min 6kg wet chemical and fire blanket present",
    ],
  },
  {
    category: "Low-Risk Food Traders",
    items: [
      "Hand wash available (minimum cold water, soap and basin) — if preparing and handling foods",
      "Using tongs and/or gloves (Nitrile, Latex & Powder free) for all food handling",
      "No hand washing required for wrapped/packaged items only",
      "Regular temperature controls (if using cold storage — check time sheets)",
    ],
  },
  {
    category: "Alcohol Traders",
    items: [
      "Alcohol Signage displayed (legal serving measures & under-18s notice / Challenge 21)",
    ],
  },
];

function buildInitialCheckItems(): CheckItem[] {
  let id = 0;
  const items: CheckItem[] = [];
  for (const section of CHECKLIST_TEMPLATE) {
    for (const label of section.items) {
      items.push({
        checkId: `check-${id++}`,
        category: section.category,
        label,
        response: null,
        notes: "",
      });
    }
  }
  return items;
}

export default function TraderCheckForm() {
  const { marketId, traderId } = useParams<{ marketId: string; traderId: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [checkItems, setCheckItems] = useState<CheckItem[]>(buildInitialCheckItems);
  const [loaded, setLoaded] = useState(false);

  const { data: trader, isLoading: loadingTrader } = useQuery<Trader>({
    queryKey: [`/api/traders/${traderId}`],
    queryFn: async () => {
      const res = await fetch(`/api/traders/${traderId}`);
      if (!res.ok) throw new Error("Failed to fetch trader");
      return res.json();
    },
  });

  const { data: existingCheck, isLoading: loadingCheck } = useQuery<TraderCheck | null>({
    queryKey: [`/api/markets/${marketId}/trader-checks/${traderId}`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks/${traderId}`);
      if (!res.ok) throw new Error("Failed to fetch check");
      return res.json();
    },
  });

  useEffect(() => {
    if (existingCheck && !loaded) {
      const saved = existingCheck.checkItems as CheckItem[];
      if (Array.isArray(saved) && saved.length > 0) {
        const template = buildInitialCheckItems();
        const merged = template.map((item) => {
          const match = saved.find((s) => s.checkId === item.checkId);
          return match ? { ...item, response: match.response, notes: match.notes } : item;
        });
        setCheckItems(merged);
      }
      setLoaded(true);
    } else if (existingCheck === null && !loaded) {
      setLoaded(true);
    }
  }, [existingCheck, loaded]);

  const saveMutation = useMutation({
    mutationFn: async (status: "draft" | "submitted") => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks/${traderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkItems,
          status,
          submittedBy: "Market Manager",
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      return res.json();
    },
    onSuccess: (_, status) => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/trader-checks`] });
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/trader-checks/${traderId}`] });
      if (status === "submitted") {
        toast({ title: "Check submitted", description: "Trader check has been submitted successfully." });
        navigate(`/market-manager/${marketId}/trader-checks`);
      } else {
        toast({ title: "Draft saved", description: "Your progress has been saved." });
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save. Please try again.", variant: "destructive" });
    },
  });

  const updateItem = (checkId: string, field: "response" | "notes", value: string) => {
    setCheckItems((prev) =>
      prev.map((item) =>
        item.checkId === checkId ? { ...item, [field]: value } : item
      )
    );
  };

  const isSubmitted = existingCheck?.status === "submitted";

  if (loadingTrader || loadingCheck) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  const categories = CHECKLIST_TEMPLATE.map((s) => s.category);

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/market-manager/${marketId}/trader-checks`)}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Trader Check</h1>
            <p className="text-muted-foreground text-sm">
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        {trader && (
          <Card data-testid="card-trader-info">
            <CardContent className="flex items-center gap-4 py-4">
              <Avatar className="h-14 w-14">
                <AvatarFallback className="text-lg font-semibold">
                  {trader.businessName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-lg font-semibold" data-testid="text-trader-business">{trader.businessName}</h2>
                <p className="text-sm text-muted-foreground">{trader.contactName} · {trader.phone}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="secondary">{trader.category}</Badge>
                  {isSubmitted && (
                    <Badge className="bg-emerald-100 text-emerald-700">Submitted</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {categories.map((category) => {
          const items = checkItems.filter((item) => item.category === category);
          return (
            <Card key={category} data-testid={`card-category-${category.toLowerCase().replace(/[\s\/]+/g, "-")}`}>
              <CardHeader>
                <CardTitle className="text-base">{category}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {items.map((item, idx) => (
                  <div key={item.checkId} className="space-y-2 pb-4 border-b last:border-0 last:pb-0" data-testid={`check-item-${item.checkId}`}>
                    <Label className="text-sm font-medium leading-snug block">
                      {idx + 1}. {item.label}
                    </Label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <RadioGroup
                        value={item.response || ""}
                        onValueChange={(val) => updateItem(item.checkId, "response", val)}
                        className="flex gap-4"
                        disabled={isSubmitted}
                      >
                        <div className="flex items-center gap-1.5">
                          <RadioGroupItem value="yes" id={`${item.checkId}-yes`} data-testid={`radio-yes-${item.checkId}`} />
                          <Label htmlFor={`${item.checkId}-yes`} className="text-sm cursor-pointer">Yes</Label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <RadioGroupItem value="no" id={`${item.checkId}-no`} data-testid={`radio-no-${item.checkId}`} />
                          <Label htmlFor={`${item.checkId}-no`} className="text-sm cursor-pointer">No</Label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <RadioGroupItem value="na" id={`${item.checkId}-na`} data-testid={`radio-na-${item.checkId}`} />
                          <Label htmlFor={`${item.checkId}-na`} className="text-sm cursor-pointer">N/A</Label>
                        </div>
                      </RadioGroup>
                      <Input
                        placeholder="Notes (optional)"
                        value={item.notes}
                        onChange={(e) => updateItem(item.checkId, "notes", e.target.value)}
                        className="flex-1"
                        disabled={isSubmitted}
                        data-testid={`input-notes-${item.checkId}`}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}

        {!isSubmitted && (
          <div className="flex gap-3 sticky bottom-4 bg-background/95 backdrop-blur-sm p-4 rounded-lg border shadow-lg">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => saveMutation.mutate("draft")}
              disabled={saveMutation.isPending}
              data-testid="button-save-draft"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Draft
            </Button>
            <Button
              className="flex-1"
              onClick={() => saveMutation.mutate("submitted")}
              disabled={saveMutation.isPending}
              data-testid="button-submit"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <SendHorizonal className="h-4 w-4 mr-2" />
              )}
              Submit
            </Button>
          </div>
        )}
      </div>
    </MarketManagerLayout>
  );
}
