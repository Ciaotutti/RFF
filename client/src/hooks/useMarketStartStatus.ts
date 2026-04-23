import { useQuery } from "@tanstack/react-query";
import type { MarketChecklist } from "@shared/schema";

function getTodayLondon(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

export function useMarketStartStatus(marketId: string | undefined, date?: string) {
  const checkDate = date || getTodayLondon();

  const { data, isLoading, refetch } = useQuery<MarketChecklist | null>({
    queryKey: [`/api/markets/${marketId}/checklists/opening`, checkDate, "market-start"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/checklists/opening?date=${checkDate}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch opening checklist");
      }
      const data = await res.json();
      return data || null;
    },
    enabled: !!marketId,
    refetchInterval: 30000,
  });

  const startedAt = data?.startedAt ? new Date(data.startedAt as unknown as string) : null;
  const startedBy = data?.startedBy || null;
  const isStarted = !!startedAt;

  return {
    isStarted,
    startedAt,
    startedBy,
    openingChecklistId: data?.id ?? null,
    hasStartedAtField: !!data?.startedAt,
    isLoading,
    refetch,
    checkDate,
    queryKey: [`/api/markets/${marketId}/checklists/opening`, checkDate, "market-start"] as const,
  };
}
