// Decorative data (sparklines, movers, group previews) needs one request per market. These go through
// a small queue so a page of cards cannot spend the API's per-IP rate limit that trades rely on.
const MAX_IN_FLIGHT = 2;
const RETRIES = 3;
const queue = [];
let inFlight = 0;
let pausedUntil = 0;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const pump = () => {
  while (inFlight < MAX_IN_FLIGHT && queue.length) {
    const job = queue.shift();
    inFlight += 1;
    job().finally(() => {
      inFlight -= 1;
      pump();
    });
  }
};

const attempt = async (url, tries = 0) => {
  const delay = pausedUntil - Date.now();
  if (delay > 0) await wait(delay);
  const res = await fetch(url);
  if (res.status === 429 && tries < RETRIES) {
    const retryAfter = Number(res.headers.get('Retry-After'));
    pausedUntil = Date.now() + (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * (tries + 1));
    return attempt(url, tries + 1);
  }
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
};

export const backgroundJson = (url) =>
  new Promise((resolve, reject) => {
    queue.push(() => attempt(url).then(resolve, reject));
    pump();
  });
