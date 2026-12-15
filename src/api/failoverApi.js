import axios from 'axios';

// One backend, hosted in two places. Vercel is tried first; if it can't be reached (e.g. blocked on some mobile data
// networks) requests move to Render automatically, and come back to Vercel later once it works again.
//   VITE_API_URL           -> primary   (Vercel)
//   VITE_API_URL_FALLBACK  -> fallback  (Render)  - optional; without it everything works as before
const PRIMARY = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const FALLBACK = (import.meta.env.VITE_API_URL_FALLBACK || '').replace(/\/+$/, '');
const HAS_FALLBACK = !!FALLBACK && FALLBACK !== PRIMARY;

const PROBE_TIMEOUT_MS = 4000;   // how long Vercel gets to answer the quick health check
const PRIMARY_RETRY_MS = 3 * 60 * 1000; // after a failure, try Vercel again after this long
const KEY = 'ihp:api-down-until';

const readDownUntil = () => { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch { return 0; } };
const writeDownUntil = (t) => { try { sessionStorage.setItem(KEY, String(t)); } catch { /* private mode: memory only */ } };
let memDownUntil = readDownUntil();
let probing = null;
let checked = false;

const isDown = () => Date.now() < memDownUntil;
const markPrimaryDown = () => { memDownUntil = Date.now() + PRIMARY_RETRY_MS; writeDownUntil(memDownUntil); };
const markPrimaryUp = () => { memDownUntil = 0; writeDownUntil(0); };

// "/api" base -> "/health" lives next to it, at the server root
const healthUrl = (base) => `${base.replace(/\/api$/, '')}/health`;

// Quick check: does the primary answer? Done once; everyone waiting shares the same check.
function probePrimary() {
  if (!probing) {
    probing = axios.get(healthUrl(PRIMARY), { timeout: PROBE_TIMEOUT_MS })
      .then(() => { markPrimaryUp(); return true; })
      .catch(() => { markPrimaryDown(); return false; })
      .finally(() => { probing = null; });
  }
  return probing;
}

// the request never reached the app (blocked / offline / DNS / timeout) or the platform itself failed
const connectionFailed = (e) => !e.response && e.code !== 'ERR_CANCELED';
const platformFailed = (e) => [502, 503, 504].includes(e.response?.status);
const isRead = (c) => ['get', 'head', 'options'].includes((c.method || 'get').toLowerCase());

// Only retry when it is safe: reads always; writes only if the request never connected or the server said "not ready".
// (a write that timed out might have been saved already, so it is not repeated)
const canRetry = (e) => {
  const c = e.config;
  if (!c || c._failedOver || !HAS_FALLBACK) return false;
  if (connectionFailed(e)) return isRead(c) || e.code === 'ERR_NETWORK';
  if (platformFailed(e)) return isRead(c) || e.response.status === 503;
  return false;
};

export function createApi(extra = {}) {
  const api = axios.create({ baseURL: PRIMARY, ...extra });
  if (!HAS_FALLBACK) return api;

  api.interceptors.request.use(async (config) => {
    if (config._failedOver) { config.baseURL = FALLBACK; return config; }
    // check Vercel on the first request of a visit, and again once a "retry later" time has passed
    if (!checked || (memDownUntil && !isDown())) { checked = true; await probePrimary(); }
    config.baseURL = isDown() ? FALLBACK : PRIMARY;
    return config;
  });

  api.interceptors.response.use((r) => r, async (error) => {
    if (!canRetry(error)) return Promise.reject(error);
    if (error.config.baseURL === PRIMARY) markPrimaryDown();
    const retry = { ...error.config, baseURL: FALLBACK, _failedOver: true };
    return api.request(retry);
  });
  return api;
}

export const API_BASE = PRIMARY;
