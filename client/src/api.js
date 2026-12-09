import { makeT } from './i18n.js';

let currentLang = 'tr';

export function setApiLang(lang) {
  currentLang = lang;
}

async function request(method, url, body, signal) {
  const t = makeT(currentLang);
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { 'X-UI-Lang': currentLang, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error(t('api.unreachable'));
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.error || t('api.failed', { status: res.status }));
    error.status = res.status;
    error.code = data?.code || null;
    throw error;
  }
  return data;
}

export function listProblems() {
  return request('GET', '/api/problems');
}

export function createProblem(problem) {
  return request('POST', '/api/problems', problem);
}

export function updateProblem(id, changes) {
  return request('PATCH', `/api/problems/${id}`, changes);
}

export function deleteProblem(id) {
  return request('DELETE', `/api/problems/${id}`);
}

export function searchProblems(q, signal) {
  return request('GET', `/api/leetcode/search?q=${encodeURIComponent(q)}`, undefined, signal);
}

export function getLanguages(refresh = false) {
  return request('GET', `/api/languages${refresh ? '?refresh=1' : ''}`);
}

export function getWorkspace() {
  return request('GET', '/api/workspace');
}

export function openWorkspace(id, lang, confirmPremium = false) {
  return request('POST', `/api/problems/${id}/workspace`, confirmPremium ? { lang, confirmPremium: true } : { lang });
}

export function closeWorkspace() {
  return request('DELETE', '/api/workspace');
}

export function getCode(id) {
  return request('GET', `/api/problems/${id}/code`);
}

export function getSettings() {
  return request('GET', '/api/settings');
}

export function updateSettings(changes) {
  return request('PATCH', '/api/settings', changes);
}

export function importProblems(data) {
  return request('POST', '/api/import', data);
}
