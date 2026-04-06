let csrfToken: string | null = null;

async function fetchCsrfToken(): Promise<string | null> {
  try {
    const res = await originalFetch("/api/csrf-token", { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      csrfToken = data.csrfToken;
      return csrfToken;
    }
  } catch {}
  return null;
}

export function clearCsrfToken() {
  csrfToken = null;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const originalFetch = window.fetch.bind(window);

window.fetch = async function csrfFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : (input as Request).url;

  if (MUTATING_METHODS.has(method) && url.startsWith("/api/")) {
    if (!csrfToken) {
      await fetchCsrfToken();
    }
    if (csrfToken) {
      const headers = new Headers(init?.headers);
      if (!headers.has("x-csrf-token")) {
        headers.set("x-csrf-token", csrfToken);
      }
      init = { ...init, headers };
    }
  }

  const response = await originalFetch(input, init);

  if (
    response.status === 403 &&
    MUTATING_METHODS.has(method) &&
    url.startsWith("/api/")
  ) {
    const cloned = response.clone();
    try {
      const json = await cloned.json();
      if (json.error?.includes("CSRF")) {
        csrfToken = null;
        await fetchCsrfToken();
        if (csrfToken) {
          const retryHeaders = new Headers(init?.headers);
          retryHeaders.set("x-csrf-token", csrfToken);
          return originalFetch(input, { ...init, headers: retryHeaders });
        }
      }
    } catch {}
  }

  return response;
};
