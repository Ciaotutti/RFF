let token: string | null = null;

export function getAuthToken(): string | null {
  if (!token) {
    token = sessionStorage.getItem('auth_token');
  }
  return token;
}

export function setAuthToken(t: string) {
  token = t;
  sessionStorage.setItem('auth_token', t);
}

export function clearAuthToken() {
  token = null;
  sessionStorage.removeItem('auth_token');
}

const originalFetch = window.fetch.bind(window);
window.fetch = function(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : (input as Request).url;
  if (url.startsWith('/api/')) {
    const t = getAuthToken();
    if (t) {
      const headers = new Headers(init?.headers);
      headers.set('X-Auth-Token', t);
      init = { ...init, headers };
    }
  }
  return originalFetch(input, init);
};
