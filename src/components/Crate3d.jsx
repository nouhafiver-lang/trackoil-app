import React, { useId } from "react";

const TYPE_COLORS = { vert: "#65a30d", rouge: "#b91c1c", noir: "#292524", mixte: "#a16207" };
const TYPE_LABELS = { vert: "أخضر", rouge: "متغير اللون", noir: "أسود", mixte: "مختلط" };
const STATUS_LABELS = { pleine: "ممتلئ", partielle: "جزئي", vide: "فارغ", en_transit: "في النقل" };
const MODE_LABELS = { vrac: "سائب", caisse: "صندوق", sachet: "كيس" };

// تمثيل ثلاثي الأبعاد حسب نمط التعبئة: سائب / صندوق / كيس.
export default function Crate3D({ fill = 0, oliveType = "vert", mode = "caisse", label, weight, status, size = 120 }) {
  const uid = useId().replace(/:/g, "");
  const f = Math.max(0, Math.min(100, Number(fill) || 0)) / 100;
  const color = TYPE_COLORS[oliveType] || TYPE_COLORS.vert;

  return (
    <div className="flex flex-col items-center">
      {mode === "sachet" ? (
        <svg viewBox="0 0 120 112" width={size} height={size} className="overflow-visible">
          <defs>
            <clipPath id={`bag-${uid}`}><path d="M38 18 Q60 8 82 18 L94 96 Q60 108 26 96 Z" /></clipPath>
          </defs>
          <path d="M38 18 Q60 8 82 18 L94 96 Q60 108 26 96 Z" fill="#f5f5f4" stroke="#a8a29e" strokeWidth="1.5" />
          {f > 0 && <rect x="20" y={96 - f * 78} width="80" height={f * 78} fill={color} opacity="0.8" clipPath={`url(#bag-${uid})`} />}
          <rect x="52" y="12" width="16" height="8" rx="2" fill="#a8a29e" />
          <line x1="34" y1="40" x2="88" y2="40" stroke="#a8a29e" strokeWidth="0.8" opacity="0.5" />
          <line x1="30" y1="66" x2="91" y2="66" stroke="#a8a29e" strokeWidth="0.8" opacity="0.5" />
        </svg>
      ) : mode === "vrac" ? (
        <svg viewBox="0 0 120 112" width={size} height={size} className="overflow-visible">
          <defs>
            <clipPath id={`silo-${uid}`}><path d="M30 30 Q60 8 90 30 L90 100 L30 100 Z" /></clipPath>
          </defs>
          <path d="M30 30 Q60 8 90 30 L90 100 L30 100 Z" fill="#f5f5f4" stroke="#a8a29e" strokeWidth="1.5" />
          {f > 0 && <rect x="28" y={100 - f * 70} width="64" height={f * 70} fill={color} opacity="0.8" clipPath={`url(#silo-${uid})`} />}
          <line x1="30" y1="60" x2="90" y2="60" stroke="#a8a29e" strokeWidth="0.8" opacity="0.5" />
          <line x1="30" y1="82" x2="90" y2="82" stroke="#a8a29e" strokeWidth="0.8" opacity="0.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 120 112" width={size} height={size} className="overflow-visible">
          <polygon points="60,8 112,34 60,60 8,34" fill="#e7e5e4" stroke="#a8a29e" strokeWidth="1.5" />
          <polygon points="8,34 60,60 60,102 8,76" fill="#f5f5f4" stroke="#a8a29e" strokeWidth="1.5" />
          <polygon points="60,60 112,34 112,76 60,102" fill="#d6d3d1" stroke="#a8a29e" strokeWidth="1.5" />
          {f > 0 && (
            <>
              <polygon points={`8,${76 - f * 42} 60,${102 - f * 42} 60,102 8,76`} fill={color} opacity="0.85" />
              <polygon points={`60,${102 - f * 42} 112,${76 - f * 42} 112,76 60,102`} fill={color} opacity="0.65" />
            </>
          )}
          <line x1="8" y1="48" x2="60" y2="74" stroke="#a8a29e" strokeWidth="0.8" opacity="0.55" />
          <line x1="8" y1="62" x2="60" y2="88" stroke="#a8a29e" strokeWidth="0.8" opacity="0.55" />
          <line x1="60" y1="74" x2="112" y2="48" stroke="#a8a29e" strokeWidth="0.8" opacity="0.55" />
          <line x1="60" y1="88" x2="112" y2="62" stroke="#a8a29e" strokeWidth="0.8" opacity="0.55" />
        </svg>
      )}
      <div className="mt-1 text-center">
        {label && <p className="text-xs font-semibold text-stone-700 font-mono">{label}</p>}
        <p className="text-xs text-stone-500">{Math.round(f * 100)}% — {weight != null ? `${weight} كغ` : "—"}</p>
        <p className="text-[11px] text-stone-400">{MODE_LABELS[mode] || mode} · {TYPE_LABELS[oliveType] || oliveType} · {STATUS_LABELS[status] || status || "—"}</p>
      </div>
    </div>
  );
}