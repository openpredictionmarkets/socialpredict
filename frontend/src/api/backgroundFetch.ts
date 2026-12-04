// Decorative data (sparklines, movers, group previews) needs one request per market. These go through
// a small queue so a page of cards cannot spend the API's per-IP rate limit that trades rely on.
const MAX_IN_FLIGHT = 2;
const RETRIES = 3;
const queue = [];
let inFlight = 0;
let pausedUntil = 0;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const abortError = () => new DOMException('The request was cancelled.', 'AbortError');

const pump = () => {
  while (inFlight < MAX_IN_FLIGHT && queue.length) {
    const job = queue.shift();
    inFlight += 1;
    job.run().finally(() => {
      inFlight -= 1;
      pump();
    });
  }
};

const attempt = async (url, signal, tries = 0) => {
  const delay = pausedUntil - Date.now();
  if (delay > 0) await wait(delay);
  if (signal?.aborted) throw abortError();
  const res = await fetch(url, { signal });
  if (res.status === 429 && tries < RETRIES) {
    const retryAfter = Number(res.headers.get('Retry-After'));
    pausedUntil = Date.now() + (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * (tries + 1));
    return attempt(url, signal, tries + 1);
  }
  if (!res.ok) {
    const error = new Error(`Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
};

// Retries 429s itself, so queries built on it should use `retry: false`.
// A cancelled job leaves the queue at once instead of spending a slot when its turn comes.
export const backgroundJson = (url, { signal } = {}) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const job = {
      run: () => attempt(url, signal).then(resolve, reject).finally(() => signal?.removeEventListener('abort', onAbort)),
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
