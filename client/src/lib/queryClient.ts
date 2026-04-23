import { QueryClient, QueryFunction } from "@tanstack/react-query";

function extractErrorFromJson(json: Record<string, unknown>): string | null {
  if (!json.error) return null;
  let message = String(json.error);
  if (json.details && Array.isArray(json.details)) {
    const fieldMessages = json.details
      .map((d: Record<string, unknown>) => d.message)
      .filter(Boolean)
      .join(". ");
    if (fieldMessages) {
      message = fieldMessages;
    }
  }
  return message;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    let message = text;
    try {
      const json = JSON.parse(text);
      const extracted = extractErrorFromJson(json);
      if (extracted) message = extracted;
    } catch {}
    throw new Error(message);
  }
}

export async function throwIfFetchFailed(res: Response, fallback: string): Promise<void> {
  if (!res.ok) {
    let message = fallback;
    try {
      const json = await res.json();
      const extracted = extractErrorFromJson(json);
      if (extracted) message = extracted;
    } catch {}
    throw new Error(message);
  }
}

export { clearCsrfToken } from "./csrfFetch";

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: true,
      staleTime: 60 * 1000,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

// Wire up offline cache persistence and outbox bootstrapping. Imports are
// lazy-side-effects so the offline subsystems initialise once at app start.
import { attachQueryPersister, hydrateQueryCache } from "./offline/queryPersist";
import { initOutbox } from "./offline/outbox";

void hydrateQueryCache(queryClient);
attachQueryPersister(queryClient);
void initOutbox();
