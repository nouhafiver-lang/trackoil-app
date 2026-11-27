import { appClient } from "@/api/appClient";
import { enqueue, getQueue, updateQueue, removeQueue, cacheSet, cacheGet } from "@/lib/offlineDb";
import { logAudit } from "@/lib/audit";

// Couche hors connexion : écriture locale immédiate, synchronisation au retour du réseau.
export function isOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

async function getActor() {
  try {
    const u = await appClient.auth.me();
    if (u) {
      localStorage.setItem("trackoil_user", JSON.stringify({ id: u.id, email: u.email, full_name: u.full_name, sector_role: u.sector_role }));
      return u;
    }
  } catch (_) { /* hors ligne */ }
  try { return JSON.parse(localStorage.getItem("trackoil_user") || "null"); } catch (_) { return null; }
}

function entityApi(name) {
  const api = appClient.entities[name];
  if (!api) throw new Error(`Entité inconnue : ${name}`);
  return api;
}

export async function offlineList(entity) {
  const api = entityApi(entity);
  if (isOnline()) {
    try {
      const items = await api.list("-created_date");
      await cacheSet(`list:${entity}`, items || []);
      return items || [];
    } catch (e) {
      const cached = await cacheGet(`list:${entity}`);
      if (cached) return cached;
      throw e;
    }
  }
  return (await cacheGet(`list:${entity}`)) || [];
}

export async function offlineCreate(entity, data) {
  const actor = await getActor();
  const opId = crypto.randomUUID();
  const payload = { ...data, client_op_id: opId };
  if (isOnline()) {
    const created = await entityApi(entity).create(payload);
    await logAudit({ action: "create", entity, record_id: created?.id, user: actor });
    const cached = (await cacheGet(`list:${entity}`)) || [];
    await cacheSet(`list:${entity}`, [created, ...cached]);
    return created;
  }
  const optimistic = {
    ...payload, id: `local_${opId}`,
    created_date: new Date().toISOString(), updated_date: new Date().toISOString(), _offline: true,
  };
  await enqueue({
    op_id: opId, entity, action: "create", payload,
    created_at: new Date().toISOString(), user_id: actor?.id || "", user_email: actor?.email || "",
    status: "pending", attempts: 0, error: "",
  });
  const cached = (await cacheGet(`list:${entity}`)) || [];
  await cacheSet(`list:${entity}`, [optimistic, ...cached]);
  return optimistic;
}

export async function offlineUpdate(entity, id, data) {
  const actor = await getActor();
  if (isOnline()) {
    const updated = await entityApi(entity).update(id, data);
    await logAudit({ action: "update", entity, record_id: id, user: actor });
    return updated;
  }
  const opId = crypto.randomUUID();
  await enqueue({
    op_id: opId, entity, action: "update", record_id: id, payload: data,
    base_updated_date: data?._base_updated_date || null,
    created_at: new Date().toISOString(), user_id: actor?.id || "", user_email: actor?.email || "",
    status: "pending", attempts: 0, error: "",
  });
  const cached = (await cacheGet(`list:${entity}`)) || [];
  await cacheSet(`list:${entity}`, cached.map(x => (x.id === id ? { ...x, ...data, _offline: true } : x)));
  return { id, ...data, _offline: true };
}

export async function offlineDelete(entity, id) {
  const actor = await getActor();
  if (isOnline()) {
    await entityApi(entity).delete(id);
    await logAudit({ action: "delete", entity, record_id: id, user: actor });
  } else {
    const opId = crypto.randomUUID();
    await enqueue({
      op_id: opId, entity, action: "delete", record_id: id,
      created_at: new Date().toISOString(), user_id: actor?.id || "", user_email: actor?.email || "",
      status: "pending", attempts: 0, error: "",
    });
  }
  const cached = (await cacheGet(`list:${entity}`)) || [];
  await cacheSet(`list:${entity}`, cached.filter(x => x.id !== id));
}

// Synchronisation : déduplication par client_op_id + détection de conflit par updated_date.
export async function syncQueue() {
  if (!isOnline()) return { synced: 0, errors: 0, conflicts: 0 };
  const queue = (await getQueue()).filter(op => op.status === "pending" || op.status === "error");
  let synced = 0, errors = 0, conflicts = 0;

  for (const op of queue) {
    try {
      op.status = "syncing";
      op.attempts = (op.attempts || 0) + 1;
      await updateQueue(op);

      if (op.action === "create") {
        const found = await entityApi(op.entity).filter({ client_op_id: op.op_id });
        const existing = Array.isArray(found) ? found : (found?.items || []);
        if (existing.length === 0) {
          const created = await entityApi(op.entity).create(op.payload);
          await logAudit({ action: "create", entity: op.entity, record_id: created?.id, user: { id: op.user_id, email: op.user_email }, meta: { sync: true } });
        }
      } else if (op.action === "update") {
        if (op.base_updated_date) {
          const current = await entityApi(op.entity).get(op.record_id).catch(() => null);
          if (current?.updated_date && new Date(current.updated_date) > new Date(op.base_updated_date)) {
            op.status = "conflict";
            op.error = "تم تعديل السجل على جهاز آخر — يلزم المراجعة قبل المزامنة";
            await updateQueue(op);
            conflicts++;
            continue;
          }
        }
        const payload = { ...op.payload };
        delete payload._base_updated_date;
        await entityApi(op.entity).update(op.record_id, payload);
        await logAudit({ action: "update", entity: op.entity, record_id: op.record_id, user: { id: op.user_id, email: op.user_email }, meta: { sync: true } });
      } else if (op.action === "delete") {
        await entityApi(op.entity).delete(op.record_id);
        await logAudit({ action: "delete", entity: op.entity, record_id: op.record_id, user: { id: op.user_id, email: op.user_email }, meta: { sync: true } });
      }

      await removeQueue(op.op_id);
      synced++;
    } catch (e) {
      op.status = "error";
      op.error = e?.message || "خطأ في المزامنة";
      await updateQueue(op);
      errors++;
    }
  }
  return { synced, errors, conflicts };
}

export async function retryOperation(opId) {
  const queue = await getQueue();
  const op = queue.find(o => o.op_id === opId);
  if (!op) return;
  op.status = "pending";
  op.error = "";
  await updateQueue(op);
}