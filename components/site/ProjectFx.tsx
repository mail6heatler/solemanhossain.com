"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./fx";

/**
 * Wakes G2's project cards: downloads projectsEngine.ts when their section is about to show. It draws nothing (`data-rider`, so the row doesn't count it as a
 * card). `motion` is the windowfx switch: off, the cards play no shows, but their switches, lens and game still answer.
 */
export default function ProjectFx({ motion }: { motion: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const row = ref.current?.parentElement, near = row?.closest<HTMLElement>(".side") ?? row; // the row itself moves sideways, off the screen
    if (!row || !near) return;
    let stop = () => {}, gone = false;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import("./projectsEngine").then((m) => { if (!gone) stop = m.startProjects(row, motion && !prefersReducedMotion()); }).catch(() => {});
    }, { rootMargin: "60% 0px" });
    io.observe(near);
    return () => { gone = true; io.disconnect(); stop(); };
  }, [motion]);
  return <span ref={ref} data-rider hidden />;
}
