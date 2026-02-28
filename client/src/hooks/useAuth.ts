import { useQuery } from "@tanstack/react-query";

interface AuthUser {
  sub: string;
  email: string;
  name: string;
  picture: string;
  email_verified: boolean;
}

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  login: () => void;
  logout: () => void;
}

export function useAuth(): AuthState {
  const { data, isLoading } = useQuery<{ isAuthenticated: boolean; user: AuthUser | null }>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) throw new Error("Failed to fetch auth status");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return {
    isAuthenticated: data?.isAuthenticated || false,
    user: data?.user || null,
    isLoading,
    login: () => {
      window.location.href = "/api/auth/login";
    },
    logout: () => {
      window.location.href = "/api/auth/logout";
    },
  };
}
