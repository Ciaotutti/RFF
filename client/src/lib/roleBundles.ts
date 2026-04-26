import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export type UserRole = "organiser" | "market_manager" | "trader";

// Stable references so dynamic-import caching dedupes preload + lazy fetches.
export const loadTraderBundle = () => import("@/bundles/trader");
export const loadMarketManagerBundle = () => import("@/bundles/market-manager");
export const loadOrganiserBundle = () => import("@/bundles/organiser");

type ComponentBundle = Record<string, ComponentType<any>>;
type TraderBundle = Awaited<ReturnType<typeof loadTraderBundle>>;
type MarketManagerBundle = Awaited<ReturnType<typeof loadMarketManagerBundle>>;
type OrganiserBundle = Awaited<ReturnType<typeof loadOrganiserBundle>>;

const RELOAD_FLAG = "__rff_chunk_reload";

function reloadOnceForStaleChunk(err: unknown): never {
  // A failed dynamic import after a deploy almost always means the chunk
  // filename was invalidated. Trigger a soft reload so the user pulls fresh
  // assets instead of seeing a broken screen. Guard against reload loops.
  if (typeof window !== "undefined") {
    try {
      const alreadyReloaded = window.sessionStorage.getItem(RELOAD_FLAG);
      if (!alreadyReloaded) {
        window.sessionStorage.setItem(RELOAD_FLAG, "1");
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }
  throw err;
}

export function clearChunkReloadFlag() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    // ignore
  }
}

export function lazyFromBundle<
  TBundle extends ComponentBundle,
  TKey extends keyof TBundle & string,
>(
  loader: () => Promise<TBundle>,
  key: TKey,
): LazyExoticComponent<TBundle[TKey]> {
  return lazy<TBundle[TKey]>(() =>
    loader()
      .then((mod) => ({ default: mod[key] }))
      .catch((err) => reloadOnceForStaleChunk(err)),
  );
}

export const lazyTrader = <K extends keyof TraderBundle & string>(key: K) =>
  lazyFromBundle<TraderBundle, K>(loadTraderBundle, key);
export const lazyMarketManager = <K extends keyof MarketManagerBundle & string>(key: K) =>
  lazyFromBundle<MarketManagerBundle, K>(loadMarketManagerBundle, key);
export const lazyOrganiser = <K extends keyof OrganiserBundle & string>(key: K) =>
  lazyFromBundle<OrganiserBundle, K>(loadOrganiserBundle, key);

export async function preloadForRole(role: UserRole | null | undefined): Promise<void> {
  if (!role) return;
  try {
    if (role === "organiser") {
      // Organisers can portal-switch into MM and trader views without an extra fetch.
      await Promise.all([loadOrganiserBundle(), loadMarketManagerBundle(), loadTraderBundle()]);
    } else if (role === "market_manager") {
      await loadMarketManagerBundle();
    } else if (role === "trader") {
      await loadTraderBundle();
    }
    clearChunkReloadFlag();
  } catch {
    // Swallow — a later lazy() call will surface the failure and trigger
    // the reload-on-stale-chunk path. We don't want a flaky preload to
    // hard-reload the page mid-login.
  }
}

export function roleFromRedirect(redirectTo: string | null | undefined): UserRole | null {
  if (!redirectTo) return null;
  if (redirectTo.startsWith("/organiser")) return "organiser";
  if (redirectTo.startsWith("/market-manager")) return "market_manager";
  return "trader";
}
