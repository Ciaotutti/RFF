import { useQuery, useQueryClient } from "@tanstack/react-query";
import { setAuthToken, clearAuthToken } from "@/lib/authToken";
import { clearCsrfToken } from "@/lib/queryClient";
import { preloadForRole, roleFromRedirect } from "@/lib/roleBundles";

interface AuthUser {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  email_verified?: boolean;
  role?: "organiser" | "market_manager" | "trader";
  entityId?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  role: "organiser" | "market_manager" | "trader" | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; redirectTo?: string }>;
  logout: () => Promise<void>;
}

export function useAuth(): AuthState {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ isAuthenticated: boolean; user: AuthUser | null }>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch auth status");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const login = async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || "Login failed" };
    }
    if (data.authToken) {
      setAuthToken(data.authToken);
    }
    await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    // Kick off the role bundle download (in parallel for organisers) and
    // wait for it before returning so the caller can navigate without a
    // chunk-fetch flash on first render.
    await preloadForRole(roleFromRedirect(data.redirectTo));
    return { success: true, redirectTo: data.redirectTo };
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    clearAuthToken();
    clearCsrfToken();
    queryClient.clear();
    window.location.href = "/login";
  };

  return {
    isAuthenticated: data?.isAuthenticated || false,
    user: data?.user || null,
    role: data?.user?.role || null,
    isLoading,
    login,
    logout,
  };
}
