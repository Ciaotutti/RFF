import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import type { ShiftSignIn } from "@shared/schema";

export function useShiftStatus(marketId: string | undefined) {
  const { user } = useAuth();

  const today = new Date().toISOString().split("T")[0];

  const { data: signIns = [], isLoading } = useQuery<ShiftSignIn[]>({
    queryKey: [`/api/markets/${marketId}/shift-sign-ins`, today, "shift-status"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/shift-sign-ins?date=${today}`);
      if (!res.ok) throw new Error("Failed to fetch shift sign-ins");
      return res.json();
    },
    enabled: !!marketId && !!user,
    refetchInterval: 30000,
  });

  const isSignedIn = signIns.some(
    (s) => s.personName === user?.name && s.role === "Market Manager" && !s.signOutTime
  );

  return { isSignedIn, isLoading };
}
