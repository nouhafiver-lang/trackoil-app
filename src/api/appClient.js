const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'trackoil_token';
const USER_KEY = 'trackoil_user';
const SIGNED_OUT_KEY = 'trackoil_signed_out';

const DEMO_USER = {
  id: 'local-demo-user',
  email: 'demo@trackoil.local',
  full_name: 'Demo User',
  role: 'admin',
  sector_role: 'admin',
};

let token = null;

try {
  token = localStorage.getItem(TOKEN_KEY) || null;
} catch {}

function readCachedUser() {
  try {
    const cached = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return cached ? { ...DEMO_USER, ...cached } : { ...DEMO_USER };
  } catch {
    return { ...DEMO_USER };
  }
}

function cacheUser(user) {
  if (!user) return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      sector_role: user.sector_role,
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
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (error) {
    throw authError(`Local API unreachable: ${error?.message || error}`, 503);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || `Request failed (${response.status})`;
    const error = authError(message, response.status);
    error.response = { data: payload };
    throw error;
  }
  return payload;
}

function setToken(value) {
  token = value || null;
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(SIGNED_OUT_KEY);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
}

function entityApi(name) {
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
    bulkCreate: (records) => api(`/entities/${name}/bulk`, {
      method: 'POST',
      body: JSON.stringify({ records: records || [] }),
    }),
    update: (id, data) => api(`/entities/${name}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data || {}),
    }),
    delete: (id) => api(`/entities/${name}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  };
}

const entities = new Proxy({}, {
  get: (target, name) => {
    if (typeof name !== 'string' || name === 'then') return undefined;
    if (!(name in target)) target[name] = entityApi(name);
    return target[name];
  },
  has: (target, name) => typeof name === 'string',
});

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is not available'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

async function upload({ file }, visibility) {
  if (!file) throw authError('A file is required');
  const data = await fileToBase64(file);
  return api('/integrations/core/upload', {
    method: 'POST',
    body: JSON.stringify({
      file: {
        name: file.name || 'file',
        mime: file.type || 'application/octet-stream',
        size: file.size || 0,
        data,
      },
      visibility,
    }),
  });
}

const auth = {
  me: async () => {
    if (token) {
      const user = await api('/auth/me');
      cacheUser(user);
      return user;
    }
    let signedOut = false;
    try {
      signedOut = localStorage.getItem(SIGNED_OUT_KEY) === '1';
    } catch {}
    if (signedOut) throw authError('Not authenticated', 401);
    return readCachedUser();
  },
  isAuthenticated: () => Boolean(token) || readCachedUser()?.id === DEMO_USER.id,
  setToken: (value) => {
    setToken(value);
    return token;
  },
  getToken: () => token,
  loginViaEmailPassword: async (email, password) => {
    const result = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(result.access_token);
    cacheUser(result.user);
    return result.user;
  },
  loginWithProvider: async (provider = 'google', returnTo = '/dashboard') => {
    const result = await api('/auth/social', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    });
    setToken(result.access_token);
    cacheUser(result.user);
    if (typeof window !== 'undefined') window.location.href = returnTo || '/dashboard';
    return result.user;
  },
  register: (payload) => api('/auth/register', { method: 'POST', body: JSON.stringify(payload || {}) }),
  verifyOtp: async (payload) => {
    const result = await api('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload || {}) });
    if (result?.access_token) {
      setToken(result.access_token);
      cacheUser(result.user);
    }
    return result;
  },
  resendOtp: (email) => api('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email: typeof email === 'string' ? email : email?.email }),
  }),
  resetPasswordRequest: (email) => api('/auth/reset-request', {
    method: 'POST',
    body: JSON.stringify({ email: typeof email === 'string' ? email : email?.email }),
  }),
  resetPassword: (payload) => api('/auth/reset', { method: 'POST', body: JSON.stringify(payload || {}) }),
  updateMe: async (data) => {
    if (token) {
      const user = await api('/auth/me/update', { method: 'PATCH', body: JSON.stringify(data || {}) });
      cacheUser(user);
      return user;
    }
    const user = { ...readCachedUser(), ...(data || {}) };
    cacheUser(user);
    return user;
  },
  logout: (returnTo) => {
    if (token) api('/auth/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
    try {
      localStorage.setItem(SIGNED_OUT_KEY, '1');
    } catch {}
    if (returnTo && typeof window !== 'undefined') window.location.href = '/login';
  },
  redirectToLogin: () => {
    if (typeof window !== 'undefined') window.location.href = '/login';
  },
};

const functions = {
  invoke: async (name, params = {}) => {
    const data = await api(`/functions/${name}`, { method: 'POST', body: JSON.stringify(params || {}) });
    return { data };
  },
};

const integrations = {
  Core: {
    UploadFile: (args) => upload(args, 'public'),
    UploadPublicFile: (args) => upload(args, 'public'),
    UploadPrivateFile: (args) => upload(args, 'private'),
    CreateFileSignedUrl: (args) => api('/integrations/core/signed-url', {
      method: 'POST',
      body: JSON.stringify(args || {}),
    }),
    ExtractDataFromUploadedFile: (args) => api('/integrations/core/extract', {
      method: 'POST',
      body: JSON.stringify(args || {}),
    }),
    InvokeLLM: (args) => api('/integrations/core/llm', {
      method: 'POST',
      body: JSON.stringify(args || {}),
    }),
  },
};

export const appClient = {
  auth,
  entities,
  functions,
  integrations,
  asServiceRole: { entities },
};

export default appClient;
