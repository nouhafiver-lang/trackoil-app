import { useEffect, useState } from "react";
import { appClient } from "@/api/appClient";

// يعيد دور المستخدم الحالي (sector_role) — افتراضي: admin إن لم يُحدد.
export function useRole() {
  const [role, setRole] = useState(null);
  useEffect(() => {
    let alive = true;
    appClient.auth.me()
      .then(u => { if (alive) setRole(u?.sector_role || "admin"); })
      .catch(() => { if (alive) setRole("viewer"); });
    return () => { alive = false; };
  }, []);
  return role;
}