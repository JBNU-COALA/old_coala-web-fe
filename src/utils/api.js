// src/utils/api.js
const AUTH_BASE = process.env.REACT_APP_API_AUTH_BASE || '';
const BOARD_BASE = process.env.REACT_APP_API_BOARD_BASE || '';

export function authHeaders() {
  const token = localStorage.getItem('token');
  const h = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export async function apiFetch(service, pathOrUrl, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase();
  const base = service === 'auth' ? AUTH_BASE : service === 'board' ? BOARD_BASE : '';
  const url = /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${base}${pathOrUrl}`;

  // headers 우선순위: opts.headers || authHeaders()
  const headers = Object.assign({}, authHeaders(), opts.headers || {});
  // body 처리: opts.rawBody === true 이면 그대로 사용, 아니면 JSON.stringify
  let body;
  if (opts.body !== undefined) {
    if (opts.rawBody) body = opts.body;
    else body = JSON.stringify(opts.body);
  }

  let finalUrl = url;
  if (opts.query && typeof opts.query === 'object') {
    const qs = new URLSearchParams(opts.query).toString();
    finalUrl += (finalUrl.includes('?') ? '&' : '?') + qs;
  }

  const fetchOpts = { method, headers };
  if (body && method !== 'GET' && method !== 'HEAD') fetchOpts.body = body;

  const res = await fetch(finalUrl, fetchOpts);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(()=>null) : await res.text().catch(()=>null);

  if (!res.ok) {
    const err = new Error(`API Error ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return { status: res.status, data };
}

export const authApi  = (path, opts) => apiFetch('auth', path, opts);
export const boardApi = (path, opts) => apiFetch('board', path, opts);
