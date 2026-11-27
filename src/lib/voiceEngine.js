// TrackOil - Voice Action Engine
// يحول الأمر الصوتي/النصي إلى إجراء حقيقي على النظام عبر LLM

import { appClient } from "@/api/appClient";

// قائمة الكيانات المدعومة وحقولها الأساسية
const ENTITY_MAP = {
  producer: { entity: "Producer", name: "name", defaults: { zone_code: "Z01" } },
  parcel: { entity: "Parcel", name: "parcel_number", defaults: { variety: "بيشولين مغربية" } },
  harvest: { entity: "Harvest", name: "parcel_id", defaults: { method: "تدوي" } },
  batch: { entity: "Batch", name: "batch_code", defaults: { unit_code: "MHJ01", status: "جديد" } },
  shipment: { entity: "Shipment", name: "batch_id", defaults: { status: "قيد الشحن" } },
};

const ROUTE_MAP = {
  dashboard: "/",
  home: "/",
  producers: "/producers",
  parcels: "/parcels",
  harvests: "/harvests",
  batches: "/batches",
  analysis: "/analysis",
  shipments: "/shipments",
  assistant: "/assistant",
  quality: "/quality",
  qc: "/quality",
  conformity: "/conformity",
  io: "/io",
  export: "/io",
  import: "/io",
  maturity: "/maturity",
  blend: "/blend",
  alerts: "/alerts",
  reports: "/reports",
  scan: "/scan",
};

export async function interpretCommand(text, lang = "ar") {
  const res = await appClient.integrations.Core.InvokeLLM({
    prompt: `أنت محرك أوامر لمنصة TrackOil لتتبع زيت الزيتون. حلل أمر المستخدم وأرجع JSON يحتوي على إجراء قابل للتنفيذ.
الأمر: "${text}"
أنواع الإجراءات الممكنة:
- navigate: الانتقال لصفحة. route ∈ [${Object.keys(ROUTE_MAP).join(", ")}]
- search_batch: البحث عن دفعة برمز التتبع. payload: { code: "..." }
- create: إنشاء سجل. payload: { entity: "producer"|"parcel"|"harvest"|"batch"|"shipment", fields: {اسم الحقل: قيمة} }
- list: عرض بيانات كيان. payload: { entity: "..." }
- query: استفسار عام. payload: { text: "..." } بارد فقط بدون تنفيذ
أرجع فقط JSON: { action_type, route?, code?, entity?, fields?, text?, reply (جملة قصيرة بالدارجة المغربية) }`,
    response_json_schema: {
      type: "object",
      properties: {
        action_type: { type: "string", enum: ["navigate", "search_batch", "create", "list", "query"] },
        route: { type: "string" },
        code: { type: "string" },
        entity: { type: "string" },
        fields: { type: "object", additionalProperties: true },
        text: { type: "string" },
        reply: { type: "string" },
      },
      required: ["action_type", "reply"],
    },
  });
  return res;
}

export async function executeCommand(cmd) {
  const type = cmd?.action_type;
  try {
    if (type === "navigate") {
      const route = ROUTE_MAP[cmd.route] || cmd.route;
      return { ok: true, navigate: route, reply: cmd.reply };
    }
    if (type === "search_batch") {
      const code = cmd.code?.trim();
      if (code) return { ok: true, navigate: `/scan?code=${encodeURIComponent(code)}`, reply: cmd.reply };
      return { ok: false, reply: "ماكاينش رمز التتبع فالأمر" };
    }
    if (type === "create") {
      const key = String(cmd.entity || "").toLowerCase();
      const map = ENTITY_MAP[key];
      if (!map) return { ok: false, reply: "ما عرفتش شنو الكيان اللي بغيتي تضيف" };
      const fields = cmd.fields || {};
      const record = { ...map.defaults, ...fields, name: fields.name || fields[map.name] };
      const created = await appClient.entities[map.entity].create(record);
      return { ok: true, created: true, id: created?.id, reply: cmd.reply || "تزاد السجل بنجاح" };
    }
    if (type === "list") {
      const key = String(cmd.entity || "").toLowerCase();
      const map = ENTITY_MAP[key];
      if (!map) return { ok: false, reply: "ما عرفتشنو الكيان اللي بغيتي تشوف" };
      const rows = await appClient.entities[map.entity].list("-created_date", 5);
      return { ok: true, rows: rows || [], reply: cmd.reply || `لقايت ${(rows || []).length} سجل` };
    }
    if (type === "query") {
      return { ok: true, reply: cmd.reply };
    }
    return { ok: false, reply: cmd.reply || "ما فهمتش الأمر" };
  } catch (err) {
    return { ok: false, reply: "خطأ فالتنفيذ: " + (cmd?.reply || "") };
  }
}