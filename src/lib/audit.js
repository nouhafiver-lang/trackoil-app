import { appClient } from "@/api/appClient";

// Journal des actions — conserve qui a fait quoi et quand.
export async function logAudit({ action, entity, record_id, user, meta }) {
  try {
    await appClient.entities.AuditLog.create({
      action,
      entity: entity || "",
      record_id: record_id || "",
      user_email: user?.email || "",
      user_id: user?.id || "",
      meta: meta ? JSON.stringify(meta) : "",
      at: new Date().toISOString(),
    });
  } catch (e) {
    console.warn("audit non enregistré", e?.message || e);
  }
}