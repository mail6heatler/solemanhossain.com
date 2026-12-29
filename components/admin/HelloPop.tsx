"use client";
import { useEffect, useRef, useState } from "react";
import AwardToon from "@/components/site/AwardToon";
import { playToon } from "@/components/site/AwardToonFx";
import type { MascotSettings } from "@/lib/mascot";
import { pickLine } from "./LoginGuard";

/** Mini Shourobh in the corner for about three seconds, saluting (the staff card's own salute, AwardToonFx.tsx); also the preview in Settings */
export default function HelloPop({ m, line, onDone }: { m: MascotSettings; line: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null), done = useRef(onDone);
  const [text] = useState(() => pickLine(line));
  done.current = onDone;
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, toon = ref.current?.querySelector(".aw-toon"), stop = toon && !calm ? playToon(toon, 350) : null;
    const t = setTimeout(() => done.current(), calm ? 3300 : 8000); // it goes when its own movement ends; this is for when nothing moves
    return () => { stop?.(); clearTimeout(t); };
  }, []);
  return <div className="lgg-hello" ref={ref} role="status" onAnimationEnd={(e) => { if (e.target === e.currentTarget) onDone(); }}><span className="lgg-pic"><AwardToon m={m} kind="office" u="lgg-hi" /></span><b>{text}</b></div>;
}
