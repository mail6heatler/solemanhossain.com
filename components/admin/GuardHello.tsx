"use client";
import { useEffect, useState } from "react";
import type { MascotSettings } from "@/lib/mascot";

/** wrong tries at the sign-in page in this tab (LoginBox.tsx counts them); getting in after one earns a salute here */
export const MISS = "lc_lgn_miss";
type Pop = typeof import("./HelloPop").default;

/** runs `go` once the page has drawn a dozen frames in a row without a hitch, or after nine seconds; the answer stops it */
function whenCalm(go: () => void) {
  let raf = 0, n = 0, last = 0;
  const from = performance.now();
  const frame = (t: number) => {
    n = last && t - last < 45 ? n + 1 : 0;
    last = t;
    if (n >= 12 || t - from > 9000) go(); else raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

/** "Welcome, boss!" on the dashboard's first page after a sign-in that didn't work at once. It covers nothing and catches no clicks. */
export default function GuardHello({ m, line }: { m: MascotSettings; line: string }) {
  const [Show, setShow] = useState<{ C: Pop } | null>(null);
  useEffect(() => {
    try { if (!sessionStorage.getItem(MISS)) return; sessionStorage.removeItem(MISS); } catch { return; }
    // downloaded first, then shown once the dashboard has finished arriving: started earlier, the salute was half over before anyone could see it
    let on = true, stop = () => {};
    void import("./HelloPop").then((x) => { if (on) stop = whenCalm(() => setShow({ C: x.default })); }).catch(() => { /* no salute then */ });
    return () => { on = false; stop(); };
  }, []);
  return Show ? <Show.C m={m} line={line} onDone={() => setShow(null)} /> : null;
}
