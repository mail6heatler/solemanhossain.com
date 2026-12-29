import type { OpsSettings } from "./ops";

/**
 * The safety score (2026-12-29, the owner's pick): 0 to 100 for how well the dashboard is protected. The ring is on the Overview's Safety card, the
 * list of what to do next in Settings → Login & security (statuses there, actions here). **Only what the owner has chosen counts**: wrong
 * tries by strangers never lower it. Worked out the same way on the server and in the page, so Settings can show what an unsaved switch would do.
 */
export type SafetyFacts = {
  /** a PIN is chosen */ pinSet: boolean;
  /** browsers remembered now, and how many of them have a finger or face */ kept: number; fingers: number;
  /** when the newest backup was made */ backup: string | null;
};
export type SafetyRow = { k: "twoStep" | "lockout" | "lock" | "pin" | "backups" | "loginLog" | "finger"; name: string; points: number; ok: boolean; /** what's so, or what to do */ say: string; tab: "security" | "backups" };
type Need = Pick<OpsSettings, "twoStep" | "lockout" | "lock" | "remember" | "pin" | "finger" | "backups" | "loginLog">;

export function safetyOf(o: Need, f: SafetyFacts) {
  const kept = o.remember.on ? f.kept : 0, fingers = o.finger.on ? Math.min(f.fingers, kept) : 0;
  const pinned = (o.pin.on && f.pinSet) || kept === fingers;
  const fresh = !!f.backup && Date.now() - new Date(f.backup).getTime() < (o.backups.every === "week" ? 8 : 2) * 86400_000;
  const rows: SafetyRow[] = [
    { k: "twoStep", name: "Two-step login", points: 30, ok: o.twoStep.on, tab: "security", say: o.twoStep.on ? "A code from your phone is needed too." : "The biggest step: someone who learns your password still can't get in." },
    { k: "lockout", name: "Lock after wrong passwords", points: 15, ok: o.lockout.on, tab: "security", say: o.lockout.on ? "Guessing is stopped after a few tries." : "Switch it on, or someone can keep guessing." },
    { k: "lock", name: "Sign out when the dashboard is closed", points: 15, ok: o.lock.on, tab: "security", say: o.lock.on ? "A closed dashboard doesn't stay open for the next person." : "Switch it on, so a closed dashboard doesn't stay signed in." },
    { k: "pin", name: "Remembered browsers ask who you are", points: 15, ok: pinned, tab: "security",
      say: !kept ? "No browser is remembered, so there's nothing to guard." : pinned ? "Each asks for your PIN, finger or face." : o.pin.on ? "Choose a PIN below." : "Switch the PIN on: now one press opens your dashboard there." },
    { k: "backups", name: "Fresh backups", points: 15, ok: o.backups.on && fresh, tab: "backups", say: !o.backups.on ? "Switch automatic backups on." : fresh ? "If anything goes wrong, you can go back." : "The newest one is old. Make one now." },
    { k: "loginLog", name: "Login history", points: 5, ok: o.loginLog.on, tab: "security", say: o.loginLog.on ? "You can see who signed in and when." : "Switch it on to see every sign-in." },
    { k: "finger", name: "Fingerprint or face", points: 5, ok: !kept || fingers > 0, tab: "security", say: !kept ? "Only for remembered browsers, and there are none." : fingers ? `Set up on ${fingers} browser${fingers === 1 ? "" : "s"}.` : "Set it up on your phone, where it's quickest." },
  ];
  const score = rows.reduce((n, r) => n + (r.ok ? r.points : 0), 0);
  // the most worthwhile first
  const next = rows.filter((r) => !r.ok).sort((a, b) => b.points - a.points)[0] ?? null;
  return { score, rows, next, level: (score >= 85 ? "ok" : score >= 60 ? "warn" : "bad") as "ok" | "warn" | "bad", word: score >= 85 ? "Strong" : score >= 60 ? "Good, could be stronger" : "Weak" };
}
