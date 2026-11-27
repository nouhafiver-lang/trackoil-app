// Rôles SaaS TrackOil — accès aux modules selon le rôle
export const sectorRoles = [
  { code: 'admin',       ar: 'مدير عام',              fr: 'Administrateur général', en: 'General Admin' },
  { code: 'producer',    ar: 'منتج زراعي',            fr: 'Producteur agricole',    en: 'Producer' },
  { code: 'cooperative', ar: 'مسؤول تعاونية / GIE',   fr: 'Coopérative / GIE',      en: 'Cooperative' },
  { code: 'mill',        ar: 'مسؤول مطحنة',           fr: 'Responsable moulin',     en: 'Mill manager' },
  { code: 'weighing',    ar: 'عامل وزن',              fr: 'Agent de pesée',         en: 'Weighing agent' },
  { code: 'quality',     ar: 'مسؤول الجودة',          fr: 'Responsable qualité',    en: 'Quality manager' },
  { code: 'transporter', ar: 'ناقل',                  fr: 'Transporteur',           en: 'Transporter' },
  { code: 'storage',     ar: 'مسؤول التخزين',         fr: 'Responsable stockage',   en: 'Storage manager' },
  { code: 'packaging',   ar: 'مسؤول التعبئة',         fr: 'Responsable conditionnement', en: 'Packaging manager' },
  { code: 'exporter',    ar: 'مصدّر / موزّع',         fr: 'Exportateur / Distributeur', en: 'Exporter' },
  { code: 'viewer',      ar: 'مشاهد (قراءة)',         fr: 'Viewer',                 en: 'Viewer' },
];

// Modules accessibles (consultation) par rôle (* = tout)
export const rolePermissions = {
  admin:       ['*'],
  producer:    ['/dashboard', '/parcels', '/harvests', '/harvest-calculator', '/crates', '/transports', '/sync', '/scan'],
  cooperative: ['/dashboard', '/producers', '/parcels', '/harvests', '/harvest-calculator', '/crates', '/transports', '/batches', '/inventory-management', '/shipments', '/logistics-map', '/gps', '/super-calculator', '/reports', '/sync', '/scan', '/archive-center'],
  mill:        ['/dashboard', '/harvests', '/batches', '/analysis', '/super-calculator', '/harvest-calculator', '/inventory-management', '/transports', '/shipments', '/logistics-map', '/gps', '/sync', '/scan', '/archive-center'],
  weighing:    ['/dashboard', '/harvests', '/crates', '/transports', '/harvest-calculator', '/sync', '/scan'],
  quality:     ['/dashboard', '/batches', '/analysis', '/alerts', '/reports', '/super-calculator', '/sync', '/archive-center'],
  transporter: ['/dashboard', '/transports', '/logistics-map', '/gps', '/sync', '/scan'],
  storage:     ['/dashboard', '/inventory-management', '/batches', '/transports', '/shipments', '/sync', '/scan'],
  packaging:   ['/dashboard', '/batches', '/inventory-management', '/transports', '/shipments', '/sync', '/scan'],
  exporter:    ['/dashboard', '/batches', '/transports', '/shipments', '/reports', '/super-calculator', '/sync', '/scan'],
  viewer:      ['/dashboard', '/reports', '/sync', '/scan'],
};

// Modules où le rôle peut saisir / modifier
export const roleWrite = {
  admin:       ['*'],
  producer:    ['/parcels', '/harvests', '/crates', '/transports'],
  cooperative: ['/producers', '/parcels', '/harvests', '/crates', '/transports', '/batches', '/inventory-management', '/gps', '/archive-center'],
  mill:        ['/harvests', '/batches', '/transports', '/inventory-management', '/gps', '/archive-center'],
  weighing:    ['/harvests', '/crates', '/transports'],
  quality:     ['/batches', '/analysis', '/archive-center'],
  transporter: ['/transports', '/gps'],
  storage:     ['/inventory-management', '/transports'],
  packaging:   ['/inventory-management', '/transports'],
  exporter:    ['/transports'],
  viewer:      [],
};

// توافق مع الأدوار القديمة حتى لا يفقد المستخدمون الحاليون وصولهم
const LEGACY_ROLES = { operator: 'weighing', logistics: 'transporter' };
export function normalizeRole(role) { return LEGACY_ROLES[role] || role || 'viewer'; }

export function canAccess(role, path) {
  const perms = rolePermissions[normalizeRole(role)] || rolePermissions.viewer;
  if (perms.includes('*')) return true;
  return perms.some((p) => path === p || path.startsWith(p + '/'));
}

export function canWrite(role, path) {
  const perms = roleWrite[normalizeRole(role)] || [];
  if (perms.includes('*')) return true;
  return perms.some((p) => path === p || path.startsWith(p + '/'));
}

// Droit de validation (verrouillage d'un enregistrement)
export function canValidate(role) {
  return ['admin', 'cooperative', 'mill', 'quality'].includes(normalizeRole(role));
}

export function roleLabel(code, lang = 'ar') {
  const r = sectorRoles.find((x) => x.code === normalizeRole(code));
  if (!r) return code;
  return lang === 'ar' ? r.ar : lang === 'en' ? r.en : r.fr;
}