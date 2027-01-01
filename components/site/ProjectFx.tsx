"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./fx";

/**
 * Wakes the drawn cards of Made, Me, Adventures (travelEngine.ts), Influences, Growth, Feed or Life: downloads their engine (projectsEngine.ts, meEngine.ts, ideasEngine.ts, growthEngine.ts, feedEngine.ts, lifeEngine.ts), or the templates' (tplEngine.ts), when the section is about to show. It draws nothing (`data-rider`, so the row doesn't count it as a
 * card). `motion` is the section's movement switch: off, the cards play no shows, but their switches, lens and game still answer.
 */
export default function ProjectFx({ motion, of = "projects" }: { motion: boolean; of?: "projects" | "me" | "travel" | "ideas" | "growth" | "feed" | "life" | "templates" }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const row = ref.current?.parentElement, near = row?.closest<HTMLElement>(".side") ?? row; // the row itself moves sideways, off the screen
    if (!row || !near) return;
    let stop = () => {}, gone = false;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      (of === "me" ? import("./meEngine") : of === "ideas" ? import("./ideasEngine") : of === "growth" ? import("./growthEngine") : of === "feed" ? import("./feedEngine") : of === "life" ? import("./lifeEngine") : of === "travel" ? import("./travelEngine") : of === "templates" ? import("./tplEngine") : import("./projectsEngine")).then((m) => { if (!gone) stop = m.start(row, motion && !prefersReducedMotion()); }).catch(() => {});
    }, { rootMargin: "60% 0px" });
    io.observe(near);
    return () => { gone = true; io.disconnect(); stop(); };
  }, [motion, of]);
  return <span ref={ref} data-rider hidden />;
}
