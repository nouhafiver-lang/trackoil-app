import { createClientFromRequest } from 'npm:@trackoil/sdk@0.0.0';
import { secrets } from 'app:runtime';

// Connecteur GPS SHAB — statut/synchronisation des positions.
export default async function (req: Request): Promise<Response> {
  try {
    const appClient = createClientFromRequest(req);
    const user = await appClient.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'status';
    const vehiclePlate = String(body.vehicle_plate || '').trim();
    const transportId = String(body.transport_id || '').trim();

    let apiKey = '';
    let baseUrl = String(body.base_url || '').replace(/\/$/, '');
    try { apiKey = secrets.get('SHAB_GPS_API_KEY') || ''; } catch (_) { apiKey = ''; }

    const missing: string[] = [];
    if (!baseUrl) missing.push('base_url — عنوان API الخاص بنظام GPS');
    if (!apiKey) missing.push('SHAB_GPS_API_KEY — مفتاح API (يُضاف في أسرار مساحة العمل)');

    if (action === 'status') {
      return Response.json({ configured: missing.length === 0, missing, ok: missing.length === 0 });
    }

    if (action === 'sync') {
      if (missing.length) return Response.json({ configured: false, missing, ok: false });
      try {
        const url = `${baseUrl}/positions${vehiclePlate ? `?plate=${encodeURIComponent(vehiclePlate)}` : ''}`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) return Response.json({ configured: true, ok: false, status: res.status }, { status: 502 });
        const payload = await res.json().catch(() => ([]));
        const positions = Array.isArray(payload) ? payload : (payload.positions || []);
        let imported = 0;
        for (const p of positions) {
          await appClient.entities.GpsPosition.create({
            transport_id: transportId,
            vehicle_plate: vehiclePlate || p.vehicle_plate || '',
            lat: Number(p.lat) || 0,
            lng: Number(p.lng) || 0,
            speed: Number(p.speed) || 0,
            heading: p.heading || '',
            recorded_at: p.recorded_at || new Date().toISOString(),
            status: p.status || 'moving',
            provider: 'shab_gps',
          });
          imported++;
        }
        return Response.json({ configured: true, ok: true, imported });
      } catch (e: any) {
        return Response.json({ configured: true, ok: false, error: e?.message || 'network error' }, { status: 502 });
      }
    }

    return Response.json({ error: 'action غير معروف' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'server error' }, { status: 500 });
  }
}