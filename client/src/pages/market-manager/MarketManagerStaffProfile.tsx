import { useAuth } from "@/hooks/useAuth";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import StaffMyProfile from "@/pages/StaffMyProfile";

export default function MarketManagerStaffProfile({ marketId: _marketId }: { marketId: string }) {
  const { user } = useAuth();
  if (!user?.entityId) {
    return (
      <MarketManagerLayout>
        <div className="text-center py-12 text-muted-foreground">
          No staff profile found. Please set up a staff member first.
        </div>
      </MarketManagerLayout>
    );
  }
  return <StaffMyProfile staffId={user.entityId} layout={MarketManagerLayout} />;
}
