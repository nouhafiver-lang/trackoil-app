import { useEffect, useState, useCallback } from "react";
import { appClient } from "@/api/appClient";
import { getQueue } from "@/lib/offlineDb";
import { syncQueue, isOnline } from "@/lib/offlineApi";

export function useOfflineSync() {
  const [online, setOnline] = useState(isOnline());
  const [pending, setPending] = useState(0);
  const [errors, setErrors] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  const refresh = useCallback(async () => {
    const q = await getQueue();
    setPending(q.filter(o => o.status === "pending").length);
    setErrors(q.filter(o => o.status === "error" || o.status === "conflict").length);
  }, []);

  const syncNow = useCallback(async () => {
    if (!isOnline()) return null;
    setSyncing(true);
    try {
      const res = await syncQueue();
      setLastSync(new Date().toISOString());
      return res;
    } finally {
      setSyncing(false);
      await refresh();
    }
  }, [refresh]);

  useEffect(() => {
    refresh();
    appClient.auth.me()
      .then(u => { if (u) localStorage.setItem("trackoil_user", JSON.stringify({ id: u.id, email: u.email, full_name: u.full_name, sector_role: u.sector_role })); })
      .catch(() => {});
    const onOnline = () => { setOnline(true); syncNow(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const interval = setInterval(() => { refresh(); if (isOnline()) syncNow(); }, 45000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(interval);
    };
  }, [refresh, syncNow]);

  return { online, pending, errors, syncing, lastSync, syncNow, refresh };
}