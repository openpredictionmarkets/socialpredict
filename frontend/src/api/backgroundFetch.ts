// Decorative data (sparklines, movers, group previews) needs one request per market. These go through
// a small queue so a page of cards cannot spend the API's per-IP rate limit that trades rely on.
const MAX_IN_FLIGHT = 2;
import type { ApiError } from './types';

const RETRIES = 3;

interface Job {
  run: () => Promise<void>;
}

const queue: Job[] = [];
let inFlight = 0;
let pausedUntil = 0;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const abortError = () => new DOMException('The request was cancelled.', 'AbortError');

const pump = () => {
  while (inFlight < MAX_IN_FLIGHT && queue.length) {
    // The loop condition guarantees a job.
    const job = queue.shift()!;
    inFlight += 1;
    job.run().finally(() => {
      inFlight -= 1;
      pump();
    });
  }
};

const attempt = async <T>(url: string, signal: AbortSignal | undefined, tries = 0): Promise<T> => {
  const delay = pausedUntil - Date.now();
  if (delay > 0) await wait(delay);
  if (signal?.aborted) throw abortError();
  const res = await fetch(url, { signal });
  if (res.status === 429 && tries < RETRIES) {
    const retryAfter = Number(res.headers.get('Retry-After'));
    pausedUntil = Date.now() + (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * (tries + 1));
    return attempt<T>(url, signal, tries + 1);
  }
  if (!res.ok) {
    const error: ApiError = new Error(`Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
};

// Retries 429s itself, so queries built on it should use `retry: false`.
// A cancelled job leaves the queue at once instead of spending a slot when its turn comes.
// T is the caller's statement of the response shape; the body is not validated.
export const backgroundJson = <T = unknown>(url: string, { signal }: { signal?: AbortSignal } = {}) =>
  new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const job: Job = {
      run: () => attempt<T>(url, signal).then(resolve, reject).finally(() => signal?.removeEventListener('abort', onAbort)),
    };
    const onAbort = () => {
      const index = queue.indexOf(job);
      if (index !== -1) {
        queue.splice(index, 1);
        reject(abortError());
      }
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    queue.push(job);
    pump();
  });
