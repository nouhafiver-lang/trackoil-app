import React from "react";

// مؤشر نضج الثمار: خضراء / متغيرة اللون (véraison) / سوداء.
export default function MaturityGauge({ green = 0, red = 0, black = 0, size = 88, compact = false, showTotal = false }) {
  const g = Math.max(0, Number(green) || 0);
  const r = Math.max(0, Number(red) || 0);
  const b = Math.max(0, Number(black) || 0);
  const rawTotal = g + r + b;
  const total = rawTotal > 0 ? Math.round((g / rawTotal) * 100) : 0;
  const pg = total;
  const pr = rawTotal > 0 ? Math.round((r / rawTotal) * 100) : 0;
  const pb = rawTotal > 0 ? 100 - pg - pr : 0;
  const invalid = rawTotal > 0 && Math.abs(rawTotal - 100) > 0.5;

  const ring = rawTotal > 0
    ? `conic-gradient(#16a34a 0% ${pg}%, #dc2626 ${pg}% ${pg + pr}%, #1c1917 ${pg + pr}% 100%)`
    : "conic-gradient(#e7e5e4 0% 100%)";

  return (
    <div className="flex items-center gap-3">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <div className="w-full h-full rounded-full" style={{ background: ring }} />
        <div className="absolute inset-0 m-auto rounded-full bg-white shadow-inner" style={{ width: size * 0.58, height: size * 0.58 }} />
      </div>
      {!compact && (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-600" /> خضراء {pg}%</div>
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /> متغيرة اللون {pr}%</div>
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-stone-900" /> سوداء {pb}%</div>
          {showTotal && (
            <p className={`pt-1 font-medium ${invalid ? "text-amber-700" : "text-emerald-600"}`}>
              المجموع: {Math.round(rawTotal)}% {invalid ? "— يجب أن يساوي 100%" : "✓"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}