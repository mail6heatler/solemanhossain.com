/**
 * Puts the dashboard's theme (app/adminThemes.css) and the left menu's width the owner dragged (SideNav.tsx's SideSizer) on <html>.
 * Nothing chosen on this device yet: Glass Aurora (the owner's pick, 2026-11-26). Shell.tsx's palette button changes it.
 *
 * It runs in three places, because one isn't enough: as a script before the first paint of the dashboard and of the sign-in page
 * (`LOOK_SCRIPT`), and by Shell.tsx when neither script ran. **Signing in moves to the dashboard without loading a new page, and a script
 * React adds that way never runs**, so the dashboard used to come up in no theme at all until a refresh (2026-12-29).
 *
 * It's sent to the browser as text (`toString`), so it must stay plain and use nothing from outside itself.
 */
export function applyLook() {
  const h = document.documentElement;
  let t = "aurora", v = 0;
  try {
    const s = JSON.parse(localStorage.getItem("lc_admin_look") || "null");
    if (s && /^(light|dark|aurora|bento)$/.test(s.t)) { t = s.t; v = Number(s.v) || 0; }
  } catch (e) { /* a blocked or broken store: Aurora */ }
  h.setAttribute("data-adm", t);
  h.setAttribute("data-adm-v", String(v));
  try {
    const w = Number(localStorage.getItem("lc_admin_side"));
    if (w >= 170 && w <= 400) { h.style.setProperty("--side-w", w + "px"); h.style.setProperty("--side-z", (w / 214).toFixed(4)); }
  } catch (e) { /* the usual width */ }
}

export const LOOK_SCRIPT = `(${applyLook.toString()})()`;
