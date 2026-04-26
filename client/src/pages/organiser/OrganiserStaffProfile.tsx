import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import OrganiserLayout from "@/components/OrganiserLayout";
import { lazyMarketManager } from "@/lib/roleBundles";

// StaffMyProfile lives in the market-manager bundle (lower-permission
// role). Loading it through `lazyMarketManager` keeps it out of the
// organiser-portal chunk's static graph (so Rollup doesn't auto-split it
// into its own chunk) and routes the dynamic import through the same
// stale-chunk reload guard used by every other role page. Organisers
// always preload the MM bundle alongside organiser-portal at login, so
// this resolves from cache with no extra fetch.
const StaffMyProfile = lazyMarketManager("StaffMyProfile");

export default function OrganiserStaffProfile() {
  const { user } = useAuth();
  if (!user?.entityId) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12 text-muted-foreground">
          No staff profile found. Please set up a staff member first.
        </div>
      </OrganiserLayout>
    );
  }
  return (
    <Suspense
      fallback={
        <OrganiserLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </OrganiserLayout>
      }
    >
      <StaffMyProfile staffId={user.entityId} layout={OrganiserLayout} />
    </Suspense>
  );
}
