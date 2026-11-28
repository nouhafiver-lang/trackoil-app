import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(__dirname, 'data');
const dbPath = path.join(dataDir, 'trackoil.db');
const distDir = path.join(rootDir, 'dist');
const port = Number(process.env.PORT || 3001);
const AI_BASE_URL = String(process.env.AI_BASE_URL || process.env.OLLAMA_BASE_URL || '').replace(/\/$/, '');
const AI_API_KEY = String(process.env.AI_API_KEY || process.env.OLLAMA_API_KEY || 'ollama').trim();
const AI_MODEL = String(process.env.AI_MODEL || process.env.OLLAMA_MODEL || 'llama3.2').trim();
const AI_ENABLED = Boolean(AI_BASE_URL);

fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

const ENTITIES = [
  'Archive', 'AuditLog', 'Batch', 'Crate', 'CrateMovement', 'ErpConnection',
  'ErpLog', 'GpsConnection', 'GpsPosition', 'Harvest', 'Inventory', 'Knowledge',
  'LabAnalysis', 'OliveTransport', 'Parcel', 'Processing', 'Producer', 'Shipment',
  'Staff', 'Subscription', 'Tracking', 'Transport', 'User',
];

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'user',
    sector_role TEXT NOT NULL DEFAULT 'admin',
    otp TEXT,
    otp_expires INTEGER,
    reset_token TEXT,
    reset_expires INTEGER,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    visibility TEXT NOT NULL,
    data BLOB NOT NULL,
    created_at TEXT NOT NULL
  );
`);

for (const name of ENTITIES) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS e_${name} (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL,
      created_by TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_e_${name}_created ON e_${name}(created_date DESC);
  `);
}

function now() {
  return new Date().toISOString();
}

function uid() {
  return crypto.randomUUID();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const actual = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name || user.email?.split('@')[0] || 'User',
    role: user.role || 'user',
    sector_role: user.sector_role || 'admin',
    created_at: user.created_at,
  };
}

function isEntity(name) {
  return /^[A-Za-z][A-Za-z0-9_]{0,50}$/.test(String(name || ''));
}

function parseRecord(row) {
  if (!row) return null;
  let data = {};
  try {
    data = JSON.parse(row.data);
  } catch {}
  return {
    ...data,
    id: row.id,
    created_date: row.created_date,
    updated_date: row.updated_date,
  };
}

function listRecords(entity) {
  return db.prepare(`SELECT * FROM e_${entity}`).all().map(parseRecord);
}

function getRecord(entity, id) {
  return parseRecord(db.prepare(`SELECT * FROM e_${entity} WHERE id = ?`).get(id));
}

function insertRecord(entity, payload, actor) {
  const id = payload.id || uid();
  const created = now();
  const data = { ...payload };
  delete data.id;
  delete data.created_date;
  delete data.updated_date;
  db.prepare(`INSERT INTO e_${entity} (id, data, created_date, updated_date, created_by) VALUES (?, ?, ?, ?, ?)`)
    .run(id, JSON.stringify(data), created, created, actor?.id || '');
  return getRecord(entity, id);
}

function updateRecord(entity, id, payload) {
  const current = getRecord(entity, id);
  if (!current) return null;
  const data = { ...current };
  delete data.id;
  delete data.created_date;
  delete data.updated_date;
  for (const [key, value] of Object.entries(payload || {})) {
    if (value !== undefined) data[key] = value;
  }
  db.prepare(`UPDATE e_${entity} SET data = ?, updated_date = ? WHERE id = ?`)
    .run(JSON.stringify(data), now(), id);
  return getRecord(entity, id);
}

function deleteRecord(entity, id) {
  const result = db.prepare(`DELETE FROM e_${entity} WHERE id = ?`).run(id);
  return result.changes > 0;
}

function compare(a, b) {
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'ar');
}

function matchesCondition(value, condition) {
  if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
    return Object.entries(condition).every(([op, expected]) => {
      if (op === '$ne') return value !== expected;
      if (op === '$in') return Array.isArray(expected) && expected.includes(value);
      if (op === '$nin') return Array.isArray(expected) && !expected.includes(value);
      if (op === '$gt') return value > expected;
      if (op === '$gte') return value >= expected;
      if (op === '$lt') return value < expected;
      if (op === '$lte') return value <= expected;
      if (op === '$contains') return String(value ?? '').includes(String(expected));
      if (op === '$exists') return Boolean(expected) === (value !== undefined);
      return matchesCondition(value, expected);
    });
  }
  if (Array.isArray(value)) return value.includes(condition);
  return value === condition;
}

function queryRecords(entity, { filter, sort, limit } = {}) {
  let rows = listRecords(entity);
  if (filter && typeof filter === 'object' && Object.keys(filter).length) {
    rows = rows.filter((row) => Object.entries(filter).every(([key, expected]) => matchesCondition(row[key], expected)));
  }
  if (sort) {
    const fields = Array.isArray(sort) ? sort : [sort];
    rows.sort((a, b) => {
      for (const field of fields) {
        const desc = String(field).startsWith('-');
        const key = String(field).replace(/^[-+]/, '');
        const result = compare(a[key], b[key]);
        if (result !== 0) return desc ? -result : result;
      }
      return 0;
    });
  }
  if (Number.isFinite(limit) && limit > 0) rows = rows.slice(0, limit);
  return rows;
}

function sessionUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const session = db.prepare('SELECT user_id FROM sessions WHERE token = ?').get(token);
  if (!session) return null;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id);
  return user || null;
}

function issueToken(user) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, user.id, now());
  return token;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 25 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
  });
  res.end(body);
}

function fail(res, status, message, extra = {}) {
  json(res, status, { error: { message }, message, ...extra });
}

async function handleEntity(req, res, segments, url, body, user) {
  const name = segments[2];
  if (!isEntity(name)) return fail(res, 400, 'Unknown entity');
  const id = segments[3];
  const method = req.method;

  if (method === 'GET' && !id) {
    let filter = null;
    if (url.searchParams.get('filter')) {
      try {
        filter = JSON.parse(url.searchParams.get('filter'));
      } catch {
        return fail(res, 400, 'Invalid filter');
      }
    }
    const sort = url.searchParams.get('sort') || undefined;
    const limitRaw = url.searchParams.get('limit');
    const limit = limitRaw ? Number(limitRaw) : undefined;
    return json(res, 200, queryRecords(name, { filter, sort, limit }));
  }

  if (method === 'GET' && id) {
    const record = getRecord(name, id);
    if (!record) return fail(res, 404, 'Record not found');
    return json(res, 200, record);
  }

  if (method === 'POST' && !id) {
    const created = insertRecord(name, body || {}, user);
    return json(res, 201, created);
  }

  if (method === 'POST' && id === 'bulk') {
    const records = Array.isArray(body) ? body : (body?.records || []);
    const created = records.map((record) => insertRecord(name, record || {}, user));
    return json(res, 201, created);
  }

  if ((method === 'PATCH' || method === 'PUT') && id) {
    const updated = updateRecord(name, id, body || {});
    if (!updated) return fail(res, 404, 'Record not found');
    return json(res, 200, updated);
  }

  if (method === 'DELETE' && id) {
    const removed = deleteRecord(name, id);
    if (!removed) return fail(res, 404, 'Record not found');
    return json(res, 200, { success: true });
  }

  return fail(res, 404, 'Route not found');
}

function erpLog(connectionId, direction, status, message, entityName = '', recordsCount = 0) {
  insertRecord('ErpLog', {
    connection_id: connectionId || '',
    direction,
    entity_name: entityName,
    status,
    message: String(message || '').slice(0, 900),
    records_count: recordsCount,
    attempts: 1,
  }, null);
}

function erpConfig(body, kind) {
  const connectionId = body?.connection_id;
  const connection = connectionId ? getRecord('ErpConnection', connectionId) : null;
  const baseUrl = body?.base_url || connection?.base_url || '';
  const apiKey = process.env.ERP_API_KEY || '';
  const mapping = body?.mapping_json || connection?.mapping_json || '';
  const envName = connection?.api_key_env || (kind === 'gps' ? 'SHAB_GPS_API_KEY' : 'ERP_API_KEY');
  const missing = [];
  if (!baseUrl) missing.push('base_url');
  if (!apiKey) missing.push(envName);
  if (!mapping) missing.push('mapping_json');
  return { baseUrl: String(baseUrl).replace(/\/+$/, ''), apiKey, mapping, missing, connection };
}

async function externalCall(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleFunction(name, body, user) {
  if (name === 'accountAccess') {
    const subscription = queryRecords('Subscription', { filter: { user_id: user?.id } })[0] || null;
    const trialEnd = subscription?.trial_end_at || new Date(Date.now() + 30 * 86400000).toISOString();
    const daysLeft = Math.max(0, Math.ceil((new Date(trialEnd).getTime() - Date.now()) / 86400000));
    return {
      account_status: subscription?.account_status || 'active',
      subscription_status: subscription?.subscription_status || 'trial',
      trial_end_at: trialEnd,
      days_left: daysLeft,
      payment_status: subscription?.payment_status || 'unpaid',
    };
  }

  if (name === 'erpSync') {
    const config = erpConfig(body, 'erp');
    const action = body?.action || 'status';
    const info = {
      configured: config.missing.length === 0,
      missing: config.missing,
      erp_type: config.connection?.erp_type || 'generic',
      base_url: config.baseUrl,
      company_code: config.connection?.company_code || '',
      last_sync_at: config.connection?.last_sync_at || null,
    };

    if (action === 'status' || action === 'test') {
      if (action === 'status') return info;
      if (!info.configured) {
        erpLog(config.connection?.id, 'test', 'error', config.missing.join(', '));
        return { ...info, ok: false };
      }
      try {
        const response = await externalCall(config.baseUrl, {
          headers: { Authorization: `Bearer ${config.apiKey}` },
        }, 12000);
        erpLog(config.connection?.id, 'test', response.ok ? 'success' : 'error', `HTTP ${response.status}`);
        return { ...info, ok: response.ok, status: response.status };
      } catch (error) {
        erpLog(config.connection?.id, 'test', 'error', error.message);
        return { ...info, ok: false, error: error.message };
      }
    }

    if (action === 'export') {
      const names = ['Producer', 'Parcel', 'Harvest', 'Batch', 'LabAnalysis', 'Transport', 'Inventory', 'Shipment', 'Crate'];
      const snapshot = {};
      for (const entity of names) snapshot[entity] = queryRecords(entity, { sort: '-created_date' });
      erpLog(config.connection?.id, 'export', 'success', 'Local export', 'multiple', Object.values(snapshot).reduce((n, rows) => n + rows.length, 0));
      return { data: snapshot, ...info };
    }

    if (action === 'import') {
      const entity = body?.entity;
      const records = body?.records;
      if (!isEntity(entity) || !Array.isArray(records)) {
        erpLog(config.connection?.id, 'import', 'error', 'Invalid entity or records');
        return { error: 'Invalid entity or records', imported: 0 };
      }
      const created = records.map((record) => insertRecord(entity, record || {}, user));
      erpLog(config.connection?.id, 'import', 'success', `Imported ${created.length}`, entity, created.length);
      return { imported: created.length };
    }

    if (action === 'push') {
      if (!info.configured) {
        erpLog(config.connection?.id, 'push', 'error', config.missing.join(', '));
        return { ...info, ok: false };
      }
      try {
        const response = await externalCall(`${config.baseUrl}/trackoil/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
          body: JSON.stringify(body?.payload || {}),
        }, 20000);
        const text = (await response.text()).slice(0, 2000);
        erpLog(config.connection?.id, 'push', response.ok ? 'success' : 'error', text);
        if (config.connection?.id) updateRecord('ErpConnection', config.connection.id, { last_sync_at: now() });
        return { ...info, ok: response.ok, status: response.status, response: text };
      } catch (error) {
        erpLog(config.connection?.id, 'push', 'error', error.message);
        return { ...info, ok: false, error: error.message };
      }
    }

    return { error: 'Unknown action', ...info };
  }

  if (name === 'shabGps') {
    const config = erpConfig(body, 'gps');
    const action = body?.action || 'status';
    const info = {
      configured: Boolean(config.baseUrl && config.apiKey),
      missing: [!config.baseUrl && 'base_url', !config.apiKey && 'SHAB_GPS_API_KEY'].filter(Boolean),
    };
    if (action === 'status') return info;
    if (!info.configured) return { ...info, ok: false };
    try {
      const response = await externalCall(`${config.baseUrl}/positions?plate=${encodeURIComponent(body?.vehicle_plate || '')}`, {
        headers: { Authorization: `Bearer ${config.apiKey}` },
      }, 12000);
      if (!response.ok) return { ...info, ok: false, status: response.status };
      const payload = await response.json();
      const positions = Array.isArray(payload) ? payload : (payload.positions || []);
      let imported = 0;
      for (const position of positions) {
        insertRecord('GpsPosition', {
          transport_id: body?.transport_id || '',
          vehicle_plate: body?.vehicle_plate || '',
          lat: Number(position.lat) || 0,
          lng: Number(position.lng) || 0,
          speed: Number(position.speed) || 0,
          heading: position.heading || '',
          recorded_at: position.recorded_at || now(),
          status: position.status || 'moving',
          provider: 'shab_gps',
        }, user);
        imported++;
      }
      return { ...info, ok: true, imported };
    } catch (error) {
      return { ...info, ok: false, error: error.message };
    }
  }

  return { error: `Unknown function: ${name}` };
}

async function callAIChat(messages, { jsonSchema, temperature = 0.2 } = {}) {
  if (!AI_ENABLED) return null;
  const body = {
    model: AI_MODEL,
    messages,
    temperature,
    stream: false,
  };
  if (jsonSchema) {
    body.response_format = { type: 'json_schema', json_schema: { name: 'response', strict: false, schema: jsonSchema } };
  }
  const res = await fetch(`${AI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI_API_KEY}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '';
  if (jsonSchema) {
    try { return JSON.parse(content); } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    }
  }
  return content;
}

async function aiStructured(prompt, schema, fileUrls = []) {
  const content = [{ type: 'text', text: prompt }];
  for (const url of (fileUrls || []).slice(0, 4)) {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) content.push({ type: 'image_url', image_url: { url } });
  }
  const messages = [
    { role: 'system', content: 'You are a helpful assistant for an olive oil traceability platform. Return valid JSON matching the requested schema. Use null for unknown values. Do not invent facts.' },
    { role: 'user', content: content.length === 1 ? prompt : content },
  ];
  try {
    const out = await callAIChat(messages, { jsonSchema: schema });
    if (out && typeof out === 'object') return out;
  } catch (e) {
    console.error('AI structured error:', e.message);
  }
  return null;
}

function schemaDefaults(schema, depth = 0) {
  if (!schema || depth > 6) return {};
  if (schema.type === 'array') return [];
  if (schema.type === 'number' || schema.type === 'integer') return 0;
  if (schema.type === 'boolean') return false;
  if (schema.type === 'string') {
    if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
    return '';
  }
  const result = {};
  for (const [key, value] of Object.entries(schema.properties || {})) {
    result[key] = schemaDefaults(value, depth + 1);
  }
  return result;
}

async function llmResult(body) {
  const schema = body?.response_json_schema;
  const prompt = String(body?.prompt || '');
  const result = schemaDefaults(schema);
  const text = prompt.replace(/\s+/g, ' ').trim();

  // Try configured open-source/OpenAI-compatible AI first
  if (AI_ENABLED && schema) {
    const ai = await aiStructured(prompt, schema, body?.file_urls || body?.fileUrls || []);
    if (ai && typeof ai === 'object') return { ...result, ...ai };
  }

  // Voice/action commands fallback
  if (Object.prototype.hasOwnProperty.call(result, 'action_type')) {
    const cmdMatch = text.match(/الأمر\s*[:：]\s*"([^"]+)"/) || text.match(/الأمر\s*[:：]\s*(.+)$/);
    const cmd = (cmdMatch ? cmdMatch[1] : text).trim();
    const c = cmd.toLowerCase();
    const routeMap = [
      ['dashboard', /لوحة|dashboard|home|الرئيسية/], ['producers', /منتج|producer/], ['parcels', /قطعة|parcel/],
      ['harvests', /حصاد|جني|harvest/], ['batches', /دفعة|lot|batch/], ['analysis', /تحليل|مختبر|analysis|lab/],
      ['shipments', /شحن|shipment/], ['assistant', /مساعد|assistant/], ['quality', /جودة|quality/],
      ['conformity', /مطابقة|conformity/], ['io', /تصدير|استيراد|import|export|io/], ['maturity', /نضج|maturity/],
      ['blend', /خلط|blend/], ['alerts', /تنبيه|alert/], ['reports', /تقرير|report/], ['scan', /مسح|qr|scan|تتبع/],
      ['inventory-management', /مخزون|inventory|stock/], ['transports', /نقل|transport/], ['gps', /gps|موقع/],
      ['archive-center', /أرشيف|archive/], ['staff-directory', /موظف|طاقم|staff/],
    ];
    const codeMatch = cmd.match(/\b([A-Z]{2,}[\w-]*-\d[\w-]*)\b/i) || cmd.match(/رمز\s*[:：]?\s*([\w-]+)/);
    if (codeMatch && /بحث|scan|تتبع|رمز|code|find/i.test(c)) {
      result.action_type = 'search_batch'; result.code = codeMatch[1]; result.reply = `غادي نقلب على الدفعة ${codeMatch[1]}`; return result;
    }
    if (/زيد|أضف|انشئ|create|add|سجل/i.test(c)) {
      const ent = /منتج|producer/.test(c) ? 'producer' : /قطعة|parcel/.test(c) ? 'parcel' : /حصاد|harvest/.test(c) ? 'harvest' : /دفعة|batch/.test(c) ? 'batch' : /شحن|shipment/.test(c) ? 'shipment' : '';
      if (ent) { result.action_type='create'; result.entity=ent; result.fields = result.fields && typeof result.fields==='object'?result.fields:{}; result.reply=`غادي نفتح إضافة ${ent}`; return result; }
    }
    if (/عرض|قائمة|list|وريني|شوف/i.test(c)) {
      const ent = /منتج|producer/.test(c) ? 'producer' : /قطعة|parcel/.test(c) ? 'parcel' : /حصاد|harvest/.test(c) ? 'harvest' : /دفعة|batch/.test(c) ? 'batch' : /شحن|shipment/.test(c) ? 'shipment' : '';
      if (ent) { result.action_type='list'; result.entity=ent; result.reply=`ها آخر سجلات ${ent}`; return result; }
    }
    for (const [route, rx] of routeMap) {
      if (rx.test(c) && /فتح|اذهب|انتقل|go|open|navigate|وريني|عرض|صفحة/i.test(c)) { result.action_type='navigate'; result.route=route; result.reply=`غادي نفتح صفحة ${route}`; return result; }
    }
    for (const [route, rx] of routeMap) if (rx.test(c)) { result.action_type='navigate'; result.route=route; result.reply=`غادي نفتح ${route}`; return result; }
    result.action_type = 'query';
    result.reply = cmd ? `وصلني الأمر: ${cmd}` : 'قول ليا شنو بغيتي ندير بالضبط.';
    return result;
  }

  if (AI_ENABLED && !schema) {
    try {
      const out = await callAIChat([{ role: 'user', content: prompt }]);
      if (typeof out === 'string' && out.trim()) return { reply: out, text: out };
    } catch {}
  }
  return result;
}

async function handleIntegration(kind, body) {
  if (kind === 'upload') {
    const file = body?.file || {};
    const raw = String(file.data || '');
    const buffer = Buffer.from(raw, 'base64');
    const id = uid();
    const visibility = body?.visibility || 'public';
    db.prepare('INSERT INTO files (id, name, mime, size, visibility, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, file.name || 'file', file.mime || 'application/octet-stream', buffer.length, visibility, buffer, now());
    const fileUrl = `/api/files/${id}`;
    return {
      id,
      file_uri: `${visibility === 'private' ? 'private' : 'public'}://${id}`,
      file_url: fileUrl,
      url: fileUrl,
      name: file.name || 'file',
      size: buffer.length,
    };
  }
  if (kind === 'signed-url') {
    const uri = String(body?.file_uri || '');
    const id = uri.split('://').pop();
    return { signed_url: `/api/files/${id}` };
  }
  if (kind === 'extract') {
    const schema = body?.json_schema || { type: 'object', properties: {} };
    const fileUrl = body?.file_url || body?.fileUrl || '';
    const text = String(body?.text || '').trim();
    if (AI_ENABLED && (fileUrl || text)) {
      const prompt = `Extract data from this document/image. Return JSON matching the schema. Focus on olive oil lab/traceability fields when present.${text ? `\n\nOCR/text:\n${text.slice(0, 12000)}` : ''}`;
      const ai = await aiStructured(prompt, schema, fileUrl ? [fileUrl] : []);
      if (ai && typeof ai === 'object') return { status: 'success', output: ai };
    }
    if (text) {
      // Free fallback: basic regex extraction for common lab fields
      const out = schemaDefaults(schema);
      const num = (labels) => { for (const l of labels) { const m = text.match(new RegExp(l + '[^0-9]{0,20}([0-9]+(?:[.,][0-9]+)?)', 'i')); if (m) return Number(m[1].replace(',', '.')); } };
      if ('acidity' in out) out.acidity = num(['acidit', 'حموضة', 'acidity']) ?? out.acidity;
      if ('peroxide' in out) out.peroxide = num(['peroxid', 'بيروكسيد', 'peroxide']) ?? out.peroxide;
      if ('k232' in out) out.k232 = num(['k232']) ?? out.k232;
      if ('k270' in out) out.k270 = num(['k270']) ?? out.k270;
      if ('delta_k' in out) out.delta_k = num(['delta ?k', 'Δk', 'دلتا']) ?? out.delta_k;
      if ('polyphenols' in out) out.polyphenols = num(['polyph', 'بوليفينول']) ?? out.polyphenols;
      if ('moisture' in out) out.moisture = num(['moisture', 'رطوبة']) ?? out.moisture;
      return { status: 'success', output: out };
    }
    return { status: 'success', output: schemaDefaults(schema) };
  }
  if (kind === 'llm') {
    return await llmResult(body);
  }
  return { error: 'Unknown integration' };
}

function serveFile(res, filePath, contentType) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;
  res.writeHead(200, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serveStatic(req, res, pathname) {
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const target = path.resolve(distDir, requested);
  if (!target.startsWith(distDir)) return fail(res, 403, 'Forbidden');
  if (serveFile(res, target, MIME[path.extname(target).toLowerCase()] || 'application/octet-stream')) return;
  serveFile(res, path.join(distDir, 'index.html'), MIME['.html']);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
      });
      return res.end();
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const segments = pathname.split('/').filter(Boolean);

    if (pathname.startsWith('/api/files/')) {
      const id = segments[2];
      const file = db.prepare('SELECT * FROM files WHERE id = ?').get(id);
      if (!file) return fail(res, 404, 'File not found');
      res.writeHead(200, { 'Content-Type': file.mime, 'Content-Length': file.size, 'Access-Control-Allow-Origin': '*' });
      return res.end(file.data);
    }

    if (!pathname.startsWith('/api/')) {
      return serveStatic(req, res, pathname);
    }

    const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) ? await readBody(req) : {};
    const user = sessionUser(req);

    if (pathname === '/api/health') return json(res, 200, { ok: true, service: 'trackoil-local-api' });

    if (pathname.startsWith('/api/entities/')) {
      return await handleEntity(req, res, segments, url, body, user);
    }

    if (pathname === '/api/public-settings' || pathname.endsWith('/public-settings/by-id/' + segments[segments.length - 1])) {
      return json(res, 200, { id: segments[segments.length - 1] || 'trackoil', public_settings: { auth_required: false } });
    }

    if (pathname.endsWith('/login-info/by-id/' + segments[segments.length - 1])) {
      return json(res, 200, {
        auth_config: { mfa_policy: 'optional', providers: ['email', 'google'] },
        organization_id: null,
      });
    }

    if (pathname.startsWith('/api/apps/') && pathname.includes('/auth/')) {
      if (pathname.endsWith('/auth/login')) {
        const found = db.prepare('SELECT * FROM users WHERE email = ?').get(String(body.email || '').toLowerCase());
        if (!found || !verifyPassword(body.password, found.password_hash)) return fail(res, 401, 'Invalid email or password');
        return json(res, 200, { access_token: issueToken(found), user: publicUser(found) });
      }
      return fail(res, 404, 'Local MFA is not configured');
    }

    if (pathname === '/api/auth/login') {
      const found = db.prepare('SELECT * FROM users WHERE email = ?').get(String(body.email || '').toLowerCase());
      if (!found || !verifyPassword(body.password, found.password_hash)) return fail(res, 401, 'Invalid email or password');
      return json(res, 200, { access_token: issueToken(found), user: publicUser(found) });
    }

    if (pathname === '/api/auth/social') {
      const provider = String(body?.provider || 'google');
      const email = `${provider}.user@trackoil.local`;
      let found = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!found) {
        const id = uid();
        db.prepare('INSERT INTO users (id, email, password_hash, full_name, role, sector_role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(id, email, hashPassword(crypto.randomBytes(16).toString('hex')), `${provider} User`, 'user', 'admin', now());
        found = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      }
      return json(res, 200, { access_token: issueToken(found), user: publicUser(found) });
    }

    if (pathname === '/api/auth/register') {
      const email = String(body?.email || '').toLowerCase().trim();
      if (!email || !body?.password) return fail(res, 400, 'Email and password are required');
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) return fail(res, 409, 'Email already registered');
      const otp = String(crypto.randomInt(100000, 1000000));
      db.prepare('INSERT INTO users (id, email, password_hash, full_name, role, sector_role, otp, otp_expires, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(uid(), email, hashPassword(body.password), email.split('@')[0], 'user', 'admin', otp, Date.now() + 10 * 60000, now());
      return json(res, 201, { needs_verification: true, dev_otp: otp });
    }

    if (pathname === '/api/auth/verify-otp') {
      const email = String(body?.email || '').toLowerCase().trim();
      const found = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      if (!found || !found.otp || found.otp !== String(body?.otpCode || '') || found.otp_expires < Date.now()) {
        return fail(res, 400, 'Invalid or expired verification code');
      }
      db.prepare('UPDATE users SET otp = NULL, otp_expires = NULL WHERE id = ?').run(found.id);
      return json(res, 200, { access_token: issueToken(found), user: publicUser(found) });
    }

    if (pathname === '/api/auth/resend-otp') {
      const found = db.prepare('SELECT * FROM users WHERE email = ?').get(String(body?.email || '').toLowerCase());
      if (!found) return fail(res, 404, 'User not found');
      const otp = String(crypto.randomInt(100000, 1000000));
      db.prepare('UPDATE users SET otp = ?, otp_expires = ? WHERE id = ?').run(otp, Date.now() + 10 * 60000, found.id);
      return json(res, 200, { success: true, dev_otp: otp });
    }

    if (pathname === '/api/auth/reset-request') {
      const found = db.prepare('SELECT * FROM users WHERE email = ?').get(String(body?.email || '').toLowerCase());
      if (!found) return json(res, 200, { success: true });
      const token = crypto.randomBytes(20).toString('hex');
      db.prepare('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?').run(token, Date.now() + 30 * 60000, found.id);
      return json(res, 200, { success: true, dev_reset_token: token });
    }

    if (pathname === '/api/auth/reset') {
      const found = db.prepare('SELECT * FROM users WHERE reset_token = ?').get(String(body?.resetToken || ''));
      if (!found || found.reset_expires < Date.now()) return fail(res, 400, 'Invalid or expired reset token');
      db.prepare('UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?')
        .run(hashPassword(body.newPassword || ''), found.id);
      return json(res, 200, { success: true });
    }

    if (pathname === '/api/auth/me') {
      if (!user) return fail(res, 401, 'Not authenticated');
      return json(res, 200, publicUser(user));
    }

    if (pathname === '/api/auth/me/update') {
      if (!user) return fail(res, 401, 'Not authenticated');
      const fields = {};
      if (body?.sector_role !== undefined) fields.sector_role = body.sector_role;
      if (body?.full_name !== undefined) fields.full_name = body.full_name;
      const keys = Object.keys(fields);
      if (keys.length) {
        db.prepare(`UPDATE users SET ${keys.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`)
          .run(...keys.map((key) => fields[key]), user.id);
      }
      return json(res, 200, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)));
    }

    if (pathname === '/api/auth/logout') {
      const auth = req.headers.authorization || '';
      if (auth.startsWith('Bearer ')) db.prepare('DELETE FROM sessions WHERE token = ?').run(auth.slice(7));
      return json(res, 200, { success: true });
    }

    if (pathname.startsWith('/api/functions/')) {
      const name = segments[2];
      const result = await handleFunction(name, body, user);
      return json(res, 200, result);
    }

    if (pathname.startsWith('/api/integrations/core/')) {
      const kind = segments[3];
      const result = await handleIntegration(kind, body);
      return json(res, 200, result);
    }

    return fail(res, 404, 'Route not found');
  } catch (error) {
    console.error(error);
    return fail(res, 500, error?.message || 'Internal server error');
  }
});

function seed() {
  if (db.prepare('SELECT COUNT(*) AS count FROM users').get().count === 0) {
    const adminId = uid();
    db.prepare('INSERT INTO users (id, email, password_hash, full_name, role, sector_role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(adminId, 'admin@trackoil.local', hashPassword('Admin123!'), 'TrackOil Admin', 'admin', 'admin', now());
    db.prepare('INSERT INTO users (id, email, password_hash, full_name, role, sector_role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uid(), 'demo@trackoil.local', hashPassword('demo123'), 'Demo User', 'user', 'admin', now());
  }

  if (db.prepare('SELECT COUNT(*) AS count FROM e_Producer').get().count > 0) return;

  const created = now();
  const producerRows = [
    { name: ' cooperative Aït Melloul', zone_code: 'Z01', group_code: 'A0', producer_number: 'P-001', country: 'المغرب', region: 'سوس', address: 'أيت ملول', phone: '+212600000001', certifications: ['COI', 'ONSSA'], trust_score: 92 },
    { name: 'تعاونية سوس', zone_code: 'Z02', group_code: 'A1', producer_number: 'P-002', country: 'المغرب', region: 'سوس', address: 'اكادير', phone: '+212600000002', certifications: ['ISO 22000'], trust_score: 88 },
  ];
  const producers = producerRows.map((row) => insertRecord('Producer', row, null));

  const parcelRows = producers.map((producer, index) => ({
    producer_id: producer.id,
    producer_name: producer.name,
    parcel_number: `PAR-${String(index + 1).padStart(3, '0')}`,
    surface_ha: 12 + index * 3,
    variety: 'بيشولتين مغربية',
    soil_type: 'طيني',
    tree_count: 240 + index * 60,
    planting_age: 18 + index,
    gps_lat: 30.4 + index * 0.01,
    gps_lng: -9.5 + index * 0.01,
    irrigation_type: 'بعلي',
  }));
  const parcels = parcelRows.map((row) => insertRecord('Parcel', row, null));

  const harvests = parcels.map((parcel, index) => insertRecord('Harvest', {
    parcel_id: parcel.id,
    producer_name: parcel.producer_name,
    parcel_number: parcel.parcel_number,
    harvest_code: `HRV-2025-${String(index + 1).padStart(3, '0')}`,
    campaign: '2025/2026',
    harvest_date: created.slice(0, 10),
    method: index ? 'ميكانيكي' : 'يدوي',
    volume_kg: 1850 + index * 420,
    estimated_volume_kg: 1900 + index * 400,
    delivered_volume_kg: 1800 + index * 410,
    crates_count: 74 + index * 16,
    maturity_index: 3.2 + index * 0.4,
    maturity_green: 65,
    maturity_red: 25,
    maturity_black: 10,
    operator: 'محمد الإدريسي',
    storage_conditions: 'مخزن جاف',
  }, null));

  const batches = harvests.map((harvest, index) => insertRecord('Batch', {
    batch_code: `BAT-2025-${String(index + 1).padStart(3, '0')}`,
    unit_code: 'MHJ01',
    harvest_ids: [harvest.id],
    producer_names: [harvest.producer_name],
    status: index ? 'في التخزين' : 'معبأ',
    total_volume: 420 + index * 90,
    current_owner: 'المعصرة',
    quality_score: 88 + index,
    grade: 'بريميوم',
    created_at_label: created.slice(0, 10),
  }, null));

  batches.forEach((batch, index) => {
    insertRecord('Processing', {
      batch_id: batch.id,
      batch_code: batch.batch_code,
      method: 'مرحلتان',
      machine_number: `M-0${index + 1}`,
      temperature: 27 + index,
      malaxation_duration: 35,
      extraction_yield: 19 + index,
      operator: 'فني المعصرة',
      processing_date: created.slice(0, 10),
      processing_code: `PRC-00${index + 1}`,
    }, null);
    insertRecord('LabAnalysis', {
      batch_id: batch.id,
      batch_code: batch.batch_code,
      acidity: 0.28 + index * 0.1,
      peroxide: 6.4 + index,
      k232: 1.8,
      k270: 0.11,
      delta_k: 0.01,
      polyphenols: 285,
      moisture: 0.12,
      organoleptic_score: 8,
      sensory_defect: 'none',
      contaminants_flag: false,
      lab_name: 'مختبر سوس',
      analysis_date: created.slice(0, 10),
    }, null);
    insertRecord('Shipment', {
      batch_id: batch.id,
      batch_code: batch.batch_code,
      ship_code: `SHIP-00${index + 1}`,
      ship_date: created.slice(0, 10),
      pallets_count: 4 + index,
      quantity_liters: 380 + index * 80,
      recipient: 'موزع محلي',
      recipient_address: 'الدار البيضاء',
      transporter: 'نقل سوس',
      transport_conditions: 'درجة حرارة محيطة',
      quality_grade: 'Extra vierge',
      packaging_type: 'بouteille',
      destination_type: 'distribution',
      status: 'تم التسليم',
    }, null);
  });

  insertRecord('Crate', {
    crate_code: 'CR-001', harvest_id: harvests[0].id, harvest_code: harvests[0].harvest_code,
    producer_name: harvests[0].producer_name, parcel_number: harvests[0].parcel_number,
    harvest_date: created.slice(0, 10), lot_number: 'L-01', capacity_kg: 25,
    fill_percentage: 80, weight_kg: 20, olive_type: 'vert', packaging_mode: 'caisse',
    status: 'pleine', location: 'المعصرة',
  }, null);

  insertRecord('Inventory', {
    batch_code: batches[0].batch_code,
    quantity_liters: 400,
    tank_code: 'T-01',
    location: 'مخزون رئيسي',
    status: 'متوفر',
  }, null);

  insertRecord('Knowledge', {
    topic: 'معايير COI',
    content: 'زيت الزيتون البكر الممتاز: حموضة حرة أقل من 0.8% وقيمة بيروكسيد أقل من 20 meq/kg.',
    source: 'مرجع محلي',
  }, null);

  insertRecord('Staff', {
    full_name: 'محمد الإدريسي', role: 'عامل معصرة', phone: '+212600000010',
    id_number: 'AB-12345', health_cert_expiry: '2027-01-01', hire_date: created.slice(0, 10),
    face_verified: true, attendance_status: 'حاضر',
  }, null);

  insertRecord('Transport', {
    direction: 'amont', truck_plate: '1234-AB-12', transporter_name: 'نقل سوس',
    driver_name: 'عامل النقل', origin: 'الحقل', destination: 'المعصرة',
    departure_at: created, quantity: 1800, unit: 'kg', unit_weight_kg: 1,
    goods_type: 'olives', transport_mode: 'caisse', status: 'livre',
    batch_id: batches[0].id, batch_code: batches[0].batch_code,
    producer_name: batches[0].producer_names?.[0] || '', parcel_number: parcels[0].parcel_number,
    campaign: '2025/2026', crates_count: 72, gross_weight: 1850, tare_weight: 50, net_weight: 1800,
    olive_maturity_green: 65, olive_maturity_red: 25, olive_maturity_black: 10,
    transport_conditions: 'جيد', reception_confirmed: true,
  }, null);

  insertRecord('OliveTransport', {
    producer_name: producers[0].name, parcel_number: parcels[0].parcel_number,
    harvest_type: 'يدوي', transport_type: 'caisse', transport_date: created.slice(0, 10),
    transport_time: '09:00', gps_lat: 30.4, gps_lng: -9.5, driver: 'عامل النقل',
    olive_state: 'طازجة', volume_kg: 1800,
  }, null);

  insertRecord('Tracking', {
    shipment_id: '', ship_code: batches[0].batch_code, lat: 33.5, lng: -7.6,
    speed: 62, heading: 'N', timestamp: created, status: 'في الطريق',
  }, null);

  insertRecord('GpsPosition', {
    transport_id: '', vehicle_plate: '1234-AB-12', lat: 31.6, lng: -8.0,
    speed: 58, heading: 'NE', recorded_at: created, status: 'moving',
    delay_flag: false, stop_flag: false, provider: 'shab_gps',
  }, null);

  insertRecord('Archive', {
    title: 'شهادة تحليل الدفعة', doc_type: 'تحليل مخبري', file_url: '',
    entity_ref: batches[0].id, tags: ['COI', 'جودة'], archived_date: created.slice(0, 10), source: 'مختبر سوس',
  }, null);

  insertRecord('Subscription', {
    user_id: 'demo', user_email: 'demo@trackoil.local',
    trial_start_at: created, trial_end_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    subscription_status: 'trial', account_status: 'active', payment_status: 'unpaid',
  }, null);
}

seed();

server.listen(port, () => {
  console.log(`TrackOil local API running at http://localhost:${port}`);
});
