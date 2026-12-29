"use client";
import { useEffect, useRef, useState } from "react";
import { toonVars } from "@/components/site/AwardToon";
import type { MascotSettings } from "@/lib/mascot";
import { SALUTE, saluteArt } from "./loginArt";
import { pickLine } from "./LoginGuard";

/**
 * Mini Shourobh in the corner for four seconds, saluting; also the preview in Settings. **Nothing here runs per frame, and there's no camera flash**
 * (the owner, 2026-12-29: the first version, borrowed from the staff card, flickered white and stuttered while the dashboard was still busy): his
 * forearm is a layer of its own that turns about the elbow, which is out of the picture, so the browser moves it by itself (app/loginGuard.css, lgg-hi).
 */
export default function HelloPop({ m, line, onDone }: { m: MascotSettings; line: string; onDone: () => void }) {
  const done = useRef(onDone);
  const [text] = useState(() => pickLine(line)), [art] = useState(() => saluteArt(m));
  done.current = onDone;
  useEffect(() => { const t = setTimeout(() => done.current(), 4600); return () => clearTimeout(t); }, []); // it goes when its own movement ends; this is for when nothing moves
  const [ex, ey] = [((SALUTE.e[0] - 22) / 196) * 100, ((SALUTE.e[1] - 16) / 170) * 100]; // the elbow, in the picture's own box
  return (
    <div className="lgg-hello" role="status" onAnimationEnd={(e) => { if (e.target === e.currentTarget) onDone(); }}>
      <span className="lgg-pic" style={toonVars(m)} aria-hidden="true">
        <div className="lgg-hb" dangerouslySetInnerHTML={{ __html: art.body + `<div class="lgg-hh">${art.head}</div>` }} />
        <div className="lgg-ha" style={{ transformOrigin: `${ex}% ${ey}%` }} dangerouslySetInnerHTML={{ __html: art.arm }} />
      </span>
      <b>{text}</b>
    </div>
  );
}
