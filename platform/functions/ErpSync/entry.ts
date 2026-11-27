import { createClientFromRequest } from 'npm:@trackoil/sdk@0.0.0';
import { secrets } from 'app:runtime';

// Connecteur ERP — prêt à configurer. Ne simule jamais une connexion réelle.
export default async function (req: Request): Promise<Response> {
  try {
    const appClient = createClientFromRequest(req);
    const user = await appClient.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'status';
    const connectionId = body.connection_id || '';

    let apiKey = '';
    try { apiKey = secrets.get('ERP_API_KEY') || ''; } catch (_) { apiKey = ''; }

    let connection = null;
    if (connectionId) {
      connection = await appClient.entities.ErpConnection
        .get(connectionId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    }

    const url = String(body.base_url || connection?.base_url || '').replace(/\/$/, '');
    const mapping = connection?.mapping_json || body.mapping_json || '';

    const missing: string[] = [];
    if (!url) missing.push('base_url — عنوان API الخاص بنظام ERP');
    if (!apiKey) missing.push('ERP_API_KEY — مفتاح API (يُضاف في أسرار مساحة العمل)');
    if (!mapping) missing.push('mapping_json — خريطة الحقول بين TrackOil و ERP');

    async function log(direction: string, status: string, message: string, records = 0) {
      try {
        await appClient.entities.ErpLog.create({
          connection_id: connectionId,
          direction,
          entity_name: body.entity || '',
          status,
          message: message.slice(0, 900),
          records_count: records,
          attempts: 1,
        });
      } catch (_) { /* journal best-effort */ }
    }

    if (action === 'status') {
      return Response.json({
        configured: missing.length === 0,
        missing,
        connection: connection
          ? {
              id: connection.id,
              name: connection.name,
              erp_type: connection.erp_type,
              base_url: connection.base_url,
              active: connection.active,
              last_sync_at: connection.last_sync_at,
            }
          : null,
      });
    }

    if (action === 'test') {
      if (missing.length) {
        await log('test', 'skipped', missing.join(' | '));
        return Response.json({ configured: false, missing });
      }
      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(12000),
        });
        await log('test', res.ok ? 'success' : 'error', `HTTP ${res.status}`);
        return Response.json({ configured: true, ok: res.ok, status: res.status });
      } catch (e: any) {
        await log('test', 'error', e?.message || 'network error');
        return Response.json({ configured: true, ok: false, error: e?.message }, { status: 502 });
      }
    }

    if (action === 'export') {
      const entities: string[] = Array.isArray(body.entities) && body.entities.length
        ? body.entities
        : ['Producer', 'Parcel', 'Harvest', 'Batch', 'LabAnalysis', 'Transport', 'Inventory', 'Shipment', 'Crate'];
      const snapshot: Record<string, any> = {};
      for (const name of entities) {
        try {
          const api: any = (appClient.asServiceRole.entities as any)[name];
          if (!api) continue;
          const res = await api.list('-created_date');
          snapshot[name] = Array.isArray(res) ? res : (res?.items || []);
        } catch (_) {
          snapshot[name] = [];
        }
      }
      const total = Object.values(snapshot).reduce((s: number, arr: any) => s + (Array.isArray(arr) ? arr.length : 0), 0);
      await log('export', 'success', `تصدير ${Object.keys(snapshot).length} كيان`, total);
      return Response.json({ configured: missing.length === 0, missing, exported_at: new Date().toISOString(), data: snapshot });
    }

    if (action === 'import') {
      const entity = body.entity;
      const records = Array.isArray(body.records) ? body.records : [];
      if (!entity || !records.length) {
        return Response.json({ error: 'entity و records مطلوبان' }, { status: 400 });
      }
      const api: any = (appClient.asServiceRole.entities as any)[entity];
      if (!api) return Response.json({ error: `كيان غير معروف: ${entity}` }, { status: 400 });
      const created = await api.bulkCreate(records);
      await log('import', 'success', `استيراد ${records.length} سجل`, records.length);
      return Response.json({ imported: Array.isArray(created) ? created.length : records.length });
    }

    if (action === 'push') {
      if (missing.length) {
        await log('push', 'skipped', missing.join(' | '));
        return Response.json({ configured: false, missing });
      }
      try {
        const res = await fetch(`${url}/trackoil/sync`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body.payload || {}),
          signal: AbortSignal.timeout(20000),
        });
        const text = await res.text();
        await log('push', res.ok ? 'success' : 'error', `HTTP ${res.status}: ${text.slice(0, 300)}`);
        return Response.json({ configured: true, ok: res.ok, status: res.status, response: text.slice(0, 2000) });
      } catch (e: any) {
        await log('push', 'error', e?.message || 'network error');
        return Response.json({ configured: true, ok: false, error: e?.message }, { status: 502 });
      }
    }

    return Response.json({ error: 'action غير معروف' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'server error' }, { status: 500 });
  }
}