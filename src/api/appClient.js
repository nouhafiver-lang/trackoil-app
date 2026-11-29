import { supabase } from '@/lib/supabase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'trackoil_token';
const USER_KEY = 'trackoil_user';
const SIGNED_OUT_KEY = 'trackoil_signed_out';
const USE_SUPABASE = Boolean(import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'https://slhnorjkfgrglxlsdpgk.supabase.co');

const DEMO_USER = {
  id: 'local-demo-user',
  email: 'demo@trackoil.local',
  full_name: 'Demo User',
  role: 'admin',
  sector_role: 'admin',
};

let token = null;
try { token = localStorage.getItem(TOKEN_KEY) || null; } catch {}

function readCachedUser() {
  try {
    const cached = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return cached ? { ...DEMO_USER, ...cached } : { ...DEMO_USER };
  } catch { return { ...DEMO_USER }; }
}

function cacheUser(user) {
  if (!user) return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify({
      id: user.id, email: user.email, full_name: user.full_name,
      role: user.role, sector_role: user.sector_role,
    }));
  } catch {}
}

function authError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  error.response = { data: { error: { message } } };
  return error;
}

async function api(path, options = {}) {
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  let response;
  try { response = await fetch(`${API_BASE}${path}`, { ...options, headers }); }
  catch (error) { throw authError(`API unreachable: ${error?.message || error}`, 503); }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || `Request failed (${response.status})`;
    const err = authError(message, response.status);
    err.response = { data: payload };
    throw err;
  }
  return payload;
}

function setToken(value) {
  token = value || null;
  try {
    if (token) { localStorage.setItem(TOKEN_KEY, token); localStorage.removeItem(SIGNED_OUT_KEY); }
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

function uid() {
  return (globalThis.crypto?.randomUUID?.() || `id_${Date.now()}_${Math.random().toString(16).slice(2)}`);
}

function tableName(name) { return `e_${String(name).toLowerCase()}`; }
function rowToEntity(row) { return { ...(row?.data || {}), id: row.id, created_at: row.created_at, updated_at: row.updated_at }; }

function applySort(rows, sort) {
  if (!sort) return rows;
  const fields = (Array.isArray(sort) ? sort : String(sort).split(',')).map(s => s.trim()).filter(Boolean);
  return rows.sort((a, b) => {
    for (const f of fields) {
      const desc = f.startsWith('-');
      const key = desc ? f.slice(1) : f;
      const av = a?.[key]; const bv = b?.[key];
      if (av === bv) continue;
      if (av == null) return 1; if (bv == null) return -1;
      return (av > bv ? 1 : -1) * (desc ? -1 : 1);
    }
    return 0;
  });
}

function matchesFilter(row, filter = {}) {
  return Object.entries(filter || {}).every(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if ('$in' in v) return v.$in.includes(row?.[k]);
      if ('$ne' in v) return row?.[k] !== v.$ne;
      if ('$contains' in v) return String(row?.[k] ?? '').includes(String(v.$contains));
    }
    return row?.[k] === v;
  });
}

function supabaseEntityApi(name) {
  const table = tableName(name);
  const listAll = async (sort, limit, filter) => {
    let q = supabase.from(table).select('id,data,created_at,updated_at');
    const { data, error } = await q;
    if (error) throw authError(error.message, 500);
    let rows = (data || []).map(rowToEntity);
    if (filter && Object.keys(filter).length) rows = rows.filter(r => matchesFilter(r, filter));
    rows = applySort(rows, sort || '-created_at');
    if (limit !== undefined) rows = rows.slice(0, Number(limit));
    return rows;
  };
  return {
    list: (sort, limit) => listAll(sort, limit),
    filter: (query = {}, options = {}) => listAll(options.sort, options.limit, query),
    get: async (id) => {
      const { data, error } = await supabase.from(table).select('id,data,created_at,updated_at').eq('id', id).maybeSingle();
      if (error) throw authError(error.message, 500);
      if (!data) throw authError('Not found', 404);
      return rowToEntity(data);
    },
    create: async (payload) => {
      const id = payload?.id || uid();
      const now = new Date().toISOString();
      const rec = { ...payload, id };
      const { data, error } = await supabase.from(table).insert({ id, data: rec, created_at: now, updated_at: now }).select('id,data,created_at,updated_at').single();
      if (error) throw authError(error.message, 500);
      return rowToEntity(data);
    },
    bulkCreate: async (records) => {
      const now = new Date().toISOString();
      const rows = (records || []).map(r => { const id = r?.id || uid(); const rec = { ...r, id }; return { id, data: rec, created_at: now, updated_at: now }; });
      if (!rows.length) return [];
      const { data, error } = await supabase.from(table).insert(rows).select('id,data,created_at,updated_at');
      if (error) throw authError(error.message, 500);
      return (data || []).map(rowToEntity);
    },
    update: async (id, payload) => {
      const existing = await supabase.from(table).select('id,data,created_at,updated_at').eq('id', id).maybeSingle();
      if (existing.error) throw authError(existing.error.message, 500);
      if (!existing.data) throw authError('Not found', 404);
      const merged = { ...(existing.data.data || {}), ...(payload || {}), id };
      const now = new Date().toISOString();
      const { data, error } = await supabase.from(table).update({ data: merged, updated_at: now }).eq('id', id).select('id,data,created_at,updated_at').single();
      if (error) throw authError(error.message, 500);
      return rowToEntity(data);
    },
    delete: async (id) => {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw authError(error.message, 500);
      return { ok: true };
    },
  };
}

function entityApi(name) {
  if (USE_SUPABASE) return supabaseEntityApi(name);
  return {
    list: (sort, limit) => {
      const params = new URLSearchParams();
      if (sort) params.set('sort', Array.isArray(sort) ? sort.join(',') : sort);
      if (limit !== undefined) params.set('limit', String(limit));
      const query = params.toString();
      return api(`/entities/${name}${query ? `?${query}` : ''}`);
    },
    filter: (query = {}, options = {}) => {
      const params = new URLSearchParams();
      if (query && Object.keys(query).length) params.set('filter', JSON.stringify(query));
      if (options.sort) params.set('sort', Array.isArray(options.sort) ? options.sort.join(',') : options.sort);
      if (options.limit !== undefined) params.set('limit', String(options.limit));
      const search = params.toString();
      return api(`/entities/${name}${search ? `?${search}` : ''}`);
    },
    get: (id) => api(`/entities/${name}/${encodeURIComponent(id)}`),
    create: (data) => api(`/entities/${name}`, { method: 'POST', body: JSON.stringify(data || {}) }),
    bulkCreate: (records) => api(`/entities/${name}/bulk`, { method: 'POST', body: JSON.stringify({ records: records || [] }) }),
    update: (id, data) => api(`/entities/${name}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data || {}) }),
    delete: (id) => api(`/entities/${name}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  };
}

const entities = new Proxy({}, {
  get: (target, name) => {
    if (typeof name !== 'string' || name === 'then') return undefined;
    if (!(name in target)) target[name] = entityApi(name);
    return target[name];
  },
  has: () => true,
});

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') return reject(new Error('FileReader unavailable'));
    const reader = new FileReader();
    reader.onload = () => { const r = String(reader.result || ''); resolve(r.includes(',') ? r.slice(r.indexOf(',') + 1) : r); };
    reader.onerror = () => reject(reader.error || new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

async function upload({ file }, visibility) {
  if (!file) throw authError('A file is required');
  if (USE_SUPABASE) {
    const path = `uploads/${Date.now()}-${(file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error } = await supabase.storage.from('uploads').upload(path, file, { upsert: true, contentType: file.type || 'application/octet-stream' });
    if (error) throw authError(error.message, 500);
    const { data } = supabase.storage.from('uploads').getPublicUrl(path);
    return { file_url: data.publicUrl, url: data.publicUrl, path, visibility: visibility || 'public' };
  }
  const data = await fileToBase64(file);
  return api('/integrations/core/upload', { method: 'POST', body: JSON.stringify({ file: { name: file.name || 'file', mime: file.type || 'application/octet-stream', size: file.size || 0, data }, visibility }) });
}

async function supabaseAuthLogin(email, password) {
  const rows = await entities.User.filter({ email });
  const user = rows.find(u => String(u.email).toLowerCase() === String(email).toLowerCase());
  if (!user || String(user.password || '') !== String(password || '')) throw authError('Invalid email or password', 401);
  const safe = { ...user }; delete safe.password;
  const fakeToken = `sb_${user.id}`;
  setToken(fakeToken); cacheUser(safe);
  return { access_token: fakeToken, user: safe };
}

const auth = {
  me: async () => {
    if (USE_SUPABASE) {
      if (token?.startsWith('sb_')) {
        const id = token.slice(3);
        try { const u = await entities.User.get(id); const safe = { ...u }; delete safe.password; cacheUser(safe); return safe; } catch {}
      }
      let signedOut = false;
      try { signedOut = localStorage.getItem(SIGNED_OUT_KEY) === '1'; } catch {}
      if (signedOut) throw authError('Not authenticated', 401);
      return readCachedUser();
    }
    if (token) { const user = await api('/auth/me'); cacheUser(user); return user; }
    let signedOut = false;
    try { signedOut = localStorage.getItem(SIGNED_OUT_KEY) === '1'; } catch {}
    if (signedOut) throw authError('Not authenticated', 401);
    return readCachedUser();
  },
  isAuthenticated: () => Boolean(token) || readCachedUser()?.id === DEMO_USER.id,
  setToken: (v) => { setToken(v); return token; },
  getToken: () => token,
  loginViaEmailPassword: async (email, password) => {
    if (USE_SUPABASE) return (await supabaseAuthLogin(email, password)).user;
    const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(result.access_token); cacheUser(result.user); return result.user;
  },
  loginWithProvider: async (_provider = 'google', returnTo = '/dashboard') => {
    if (USE_SUPABASE) { if (typeof window !== 'undefined') window.location.href = returnTo || '/dashboard'; return readCachedUser(); }
    const result = await api('/auth/social', { method: 'POST', body: JSON.stringify({ provider: _provider }) });
    setToken(result.access_token); cacheUser(result.user);
    if (typeof window !== 'undefined') window.location.href = returnTo || '/dashboard';
    return result.user;
  },
  register: async (payload) => {
    if (USE_SUPABASE) {
      const user = await entities.User.create({ ...payload, role: payload?.role || 'user', sector_role: payload?.sector_role || 'user' });
      const safe = { ...user }; delete safe.password;
      return { user: safe };
    }
    return api('/auth/register', { method: 'POST', body: JSON.stringify(payload || {}) });
  },
  verifyOtp: async (payload) => {
    if (USE_SUPABASE) return { ok: true, user: readCachedUser() };
    const result = await api('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload || {}) });
    if (result?.access_token) { setToken(result.access_token); cacheUser(result.user); }
    return result;
  },
  resendOtp: async (email) => USE_SUPABASE ? { ok: true } : api('/auth/resend-otp', { method: 'POST', body: JSON.stringify({ email: typeof email === 'string' ? email : email?.email }) }),
  resetPasswordRequest: async (email) => USE_SUPABASE ? { ok: true } : api('/auth/reset-request', { method: 'POST', body: JSON.stringify({ email: typeof email === 'string' ? email : email?.email }) }),
  resetPassword: async (payload) => USE_SUPABASE ? { ok: true } : api('/auth/reset', { method: 'POST', body: JSON.stringify(payload || {}) }),
  updateMe: async (data) => {
    if (USE_SUPABASE) {
      const me = await auth.me();
      if (me?.id && !String(me.id).startsWith('local-demo')) {
        const user = await entities.User.update(me.id, data || {});
        const safe = { ...user }; delete safe.password; cacheUser(safe); return safe;
      }
      const user = { ...readCachedUser(), ...(data || {}) }; cacheUser(user); return user;
    }
    if (token) { const user = await api('/auth/me/update', { method: 'PATCH', body: JSON.stringify(data || {}) }); cacheUser(user); return user; }
    const user = { ...readCachedUser(), ...(data || {}) }; cacheUser(user); return user;
  },
  logout: (returnTo) => {
    if (!USE_SUPABASE && token) api('/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    try { localStorage.setItem(SIGNED_OUT_KEY, '1'); } catch {}
    if (returnTo && typeof window !== 'undefined') window.location.href = '/login';
  },
  redirectToLogin: () => { if (typeof window !== 'undefined') window.location.href = '/login'; },
};

const functions = {
  invoke: async (name, params = {}) => {
    if (USE_SUPABASE && !import.meta.env.VITE_API_BASE_URL) return { data: { ok: false, error: 'Function backend not configured' } };
    const data = await api(`/functions/${name}`, { method: 'POST', body: JSON.stringify(params || {}) });
    return { data };
  },
};

const AI_BASE = (import.meta.env.VITE_AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
const AI_KEY = import.meta.env.VITE_AI_API_KEY || '';
const AI_MODEL = import.meta.env.VITE_AI_MODEL || 'llama-3.3-70b-versatile';

async function directLLM(args = {}) {
  if (!AI_KEY) throw authError('AI not configured. Set VITE_AI_API_KEY or VITE_API_BASE_URL.', 503);
  const prompt = args.prompt || '';
  const schema = args.response_json_schema;
  const system = schema
    ? 'Return valid JSON only. No markdown. Match the requested schema.'
    : 'You are a helpful assistant.';
  const user = schema ? `${prompt}\n\nJSON schema:\n${JSON.stringify(schema)}` : prompt;
  const res = await fetch(`${AI_BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI_KEY}` },
    body: JSON.stringify({ model: AI_MODEL, temperature: 0.2, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw authError(payload?.error?.message || `AI request failed (${res.status})`, res.status);
  const content = payload?.choices?.[0]?.message?.content || '';
  if (!schema) return content;
  try { return JSON.parse(content); } catch {
    const m = content.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (m) return JSON.parse(m[0]);
    throw authError('AI returned invalid JSON', 502);
  }
}

async function directExtract(args = {}) {
  const schema = args?.json_schema;
  if (!schema) throw authError('json_schema is required', 400);
  let text = '';
  if (args?.file_url) {
    try { const r = await fetch(args.file_url); text = await r.text(); } catch {}
  }
  if (!text) text = JSON.stringify(args?.input || args || {});
  const prompt = `Extract structured data from this content. Return only JSON matching schema.\n\nCONTENT:\n${text.slice(0, 12000)}`;
  if (AI_KEY) {
    const output = await directLLM({ prompt, response_json_schema: schema });
    return { status: 'success', output };
  }
  return { status: 'error', output: {}, error: 'AI extraction not configured' };
}

const integrations = {
  Core: {
    UploadFile: (args) => upload(args, 'public'),
    UploadPublicFile: (args) => upload(args, 'public'),
    UploadPrivateFile: (args) => upload(args, 'private'),
    CreateFileSignedUrl: (args) => USE_SUPABASE ? Promise.resolve({ signed_url: args?.file_url || args?.url }) : api('/integrations/core/signed-url', { method: 'POST', body: JSON.stringify(args || {}) }),
    ExtractDataFromUploadedFile: async (args) => {
      if (USE_SUPABASE && !import.meta.env.VITE_API_BASE_URL) return directExtract(args);
      return api('/integrations/core/extract', { method: 'POST', body: JSON.stringify(args || {}) });
    },
    InvokeLLM: async (args) => {
      if (USE_SUPABASE && !import.meta.env.VITE_API_BASE_URL) return directLLM(args);
      return api('/integrations/core/llm', { method: 'POST', body: JSON.stringify(args || {}) });
    },
  },
};

export const appClient = { auth, entities, functions, integrations, asServiceRole: { entities } };
export default appClient;
