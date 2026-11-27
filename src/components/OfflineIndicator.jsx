import React from "react";
import { Link } from "react-router-dom";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";
import { useOfflineSync } from "@/lib/useOfflineSync";

export default function OfflineIndicator() {
  const { online, pending, errors, syncing, syncNow } = useOfflineSync();

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${online ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-amber-50 border-amber-200 text-amber-800"}`}>
      {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
      <span>{online ? "متصل" : "دون اتصال"}</span>
      {pending > 0 && <span className="bg-white/70 rounded-full px-1.5">{pending} في الانتظار</span>}
      {errors > 0 && <span className="text-red-600 font-medium">{errors} خطأ</span>}
      {online && (pending > 0 || errors > 0) && (
        <button onClick={syncNow} disabled={syncing} className="text-emerald-700 hover:text-emerald-900">
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
        </button>
      )}
      <Link to="/sync" className="underline hover:no-underline">المزامنة</Link>
    </div>
  );
}