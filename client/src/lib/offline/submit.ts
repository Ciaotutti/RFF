import { isOnline } from './network';
import { enqueue, flushOutbox, type EnqueueOptions } from './outbox';

export interface SubmitResult {
  ok: boolean;
  queued: boolean;
  status?: number;
  data?: unknown;
  error?: string;
  envelopeId?: string;
}

/**
 * Submit a mutation that will succeed offline by being persisted to the
 * outbox. When online, it is sent immediately; if it fails for transient
 * reasons it is queued. When offline, it is queued straight away and
 * resolves with `{ queued: true }` so the caller can show the optimistic
 * UI / "saved locally" state.
 */
export async function submitOfflineFirst(opts: EnqueueOptions): Promise<SubmitResult> {
  if (isOnline()) {
    try {
      const hasPhotos = opts.photos && opts.photos.length > 0;
      const hasForm = opts.formFields && Object.keys(opts.formFields).length > 0;
      let body: BodyInit | undefined;
      let headers: Record<string, string> = {};
      if (hasPhotos || hasForm) {
        const fd = new FormData();
        if (opts.formFields) {
          for (const [k, v] of Object.entries(opts.formFields)) fd.append(k, v);
        }
        if (opts.photos) {
          for (const p of opts.photos) fd.append(p.field, p.file, p.file.name);
        }
        body = fd;
      } else if (opts.jsonBody !== undefined) {
        body = JSON.stringify(opts.jsonBody);
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(opts.url, {
        method: opts.method,
        credentials: 'include',
        headers,
        body,
      });
      if (res.ok) {
        let data: unknown = null;
        try { data = await res.json(); } catch { /* not json */ }
        return { ok: true, queued: false, status: res.status, data };
      }
      // 4xx (non-retryable) → bubble error to caller; 5xx → queue
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
        let msg = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          if (j?.error) msg = String(j.error);
        } catch { /* ignore */ }
        return { ok: false, queued: false, status: res.status, error: msg };
      }
      // transient — fall through to queue
    } catch {
      // network blip — fall through to queue
    }
  }
  const env = await enqueue(opts);
  // best-effort flush in case we're actually online
  if (isOnline()) void flushOutbox();
  return { ok: true, queued: true, envelopeId: env.id };
}
