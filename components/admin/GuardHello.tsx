"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { MascotSettings } from "@/lib/mascot";

/** wrong tries at the sign-in page in this tab (LoginBox.tsx counts them); getting in after one earns a salute here */
export const MISS = "lc_lgn_miss";
const HelloPop = dynamic(() => import("./HelloPop"), { ssr: false });

/** "Welcome, boss!" on the dashboard's first page after a sign-in that didn't work at once. It covers nothing and catches no clicks. */
export default function GuardHello({ m, line }: { m: MascotSettings; line: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try { if (!sessionStorage.getItem(MISS)) return; sessionStorage.removeItem(MISS); } catch { return; }
    // once the page has settled: on a slow computer the salute would be over before the Overview had finished drawing
    if (!("requestIdleCallback" in window)) { setTimeout(() => setOn(true), 900); return; }
    requestIdleCallback(() => setOn(true), { timeout: 4000 });
  }, []);
  return on ? <HelloPop m={m} line={line} onDone={() => setOn(false)} /> : null;
}
