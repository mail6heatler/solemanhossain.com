/*
 * The dashboard's left menu, each link as the owner made it (2026-12-01, the owner asked): its own name, a logo from the palette
 * (a Tabler icon or an emoji) and a colour, hidden from the menu, or pinned to its top. Dividers can be named (a small group title)
 * or removed. Stored in settings.adminNavLook by page address, or "|0", "|1"… for the dividers; only the dashboard reads it.
 * Every icon named here is kept in the site's icon font by scripts/icons-subset.py, so the palette never loads the full set.
 */

export type NavLook = { label?: string; icon?: string; emoji?: string; color?: string; hidden?: boolean; pin?: boolean };
export type NavLooks = Record<string, NavLook>;

/** Colours a logo can take: they read on the dark menu and in every dashboard theme. Empty is the theme's own. */
export const NAV_COLORS: { key: string; name: string; hex: string }[] = [
  { key: "red", name: "Red", hex: "#f2645a" },
  { key: "orange", name: "Orange", hex: "#f59a3c" },
  { key: "yellow", name: "Yellow", hex: "#f2c94c" },
  { key: "green", name: "Green", hex: "#4cc38a" },
  { key: "teal", name: "Teal", hex: "#2fc4c0" },
  { key: "blue", name: "Blue", hex: "#5b9cf5" },
  { key: "violet", name: "Violet", hex: "#9b7bf7" },
  { key: "pink", name: "Pink", hex: "#f06bb0" },
  { key: "white", name: "White", hex: "#f5f2ee" },
];
export const navColor = (k?: string) => NAV_COLORS.find((c) => c.key === k)?.hex;

/** The palette's icons, in groups (Tabler Icons names). */
export const NAV_ICON_GROUPS: { name: string; icons: string[] }[] = [
  { name: "Dashboard", icons: ["layout-dashboard", "home", "layout-navbar", "layout-bottombar", "layout-grid", "layout-cards", "layout-list", "layout-columns", "apps", "app-window", "browser", "adjustments", "settings", "palette", "photo", "cards", "inbox", "bell", "speakerphone", "rocket", "news", "bolt", "mood-happy", "sparkles"] },
  { name: "Writing", icons: ["notes", "note", "notebook", "book", "book-2", "books", "pencil", "writing", "feather", "article", "file-text", "clipboard-text", "quote", "message", "message-circle", "messages", "bulb", "brain", "list-check", "checklist", "bookmark", "tag", "hash", "letter-case"] },
  { name: "Work & study", icons: ["briefcase", "building", "id-badge", "certificate", "school", "award", "trophy", "medal", "chart-bar", "chart-line", "chart-pie", "presentation", "database", "table", "calculator", "code", "terminal-2", "device-laptop", "cpu", "robot", "flask", "microscope", "target", "flag"] },
  { name: "Travel", icons: ["plane", "plane-departure", "train", "bus", "car", "bike", "ship", "map", "map-pin", "map-2", "world", "compass", "ticket", "luggage", "beach", "mountain", "camera", "route", "tent", "building-skyscraper", "sun", "moon", "cloud", "umbrella"] },
  { name: "Fun", icons: ["device-gamepad-2", "puzzle", "music", "headphones", "movie", "device-tv", "microphone", "guitar-pick", "ball-football", "ball-basketball", "cricket", "swimming", "run", "pizza", "coffee", "cake", "gift", "balloon", "confetti", "mood-smile", "ghost", "alien", "cat", "dog"] },
  { name: "People & social", icons: ["user", "users", "user-heart", "heart", "heart-handshake", "star", "thumb-up", "friends", "address-book", "phone", "mail", "send", "at", "share", "link", "brand-whatsapp", "brand-facebook", "brand-instagram", "brand-linkedin", "brand-github", "brand-youtube", "brand-x", "brand-telegram", "world-www"] },
  { name: "Shapes & things", icons: ["circle", "square", "triangle", "hexagon", "diamond", "star-filled", "heart-filled", "crown", "flame", "leaf", "plant", "flower", "snowflake", "droplet", "rainbow", "planet", "key", "lock", "shield", "eye", "clock", "calendar", "home-heart", "box"] },
];

/** The palette's emoji, in groups. */
export const NAV_EMOJI_GROUPS: { name: string; emoji: string[] }[] = [
  { name: "Faces", emoji: ["😀", "😎", "🤩", "🥳", "😇", "🤓", "🧐", "😴", "🤠", "🥰", "😂", "🙃", "🤖", "👻", "👽", "🦄"] },
  { name: "Things", emoji: ["📝", "📚", "📖", "💼", "🏆", "🥇", "🎓", "💡", "🧠", "💻", "📊", "🗂️", "📌", "📎", "🔧", "⚙️"] },
  { name: "Travel", emoji: ["✈️", "🚀", "🚂", "🚌", "🚲", "🛺", "🗺️", "🧭", "🏝️", "🏔️", "🏕️", "🌍", "🎫", "🧳", "📸", "🌆"] },
  { name: "Fun", emoji: ["🎮", "🎧", "🎵", "🎬", "📺", "🎤", "⚽", "🏏", "🏀", "🍕", "☕", "🍰", "🎁", "🎈", "🎉", "🎨"] },
  { name: "Nature", emoji: ["🌸", "🌻", "🌿", "🍀", "🌈", "⭐", "🌙", "☀️", "🔥", "💧", "❄️", "⚡", "🌊", "🍁", "🌵", "🪐"] },
  { name: "Hearts & signs", emoji: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "✨", "💫", "✅", "📣", "🔔", "💬", "👋", "🙌"] },
];

const ICON_RX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const KEY_RX = /^(\/admin(\/[a-z0-9-]+)*|\|\d{1,2})$/i;

/** Cleans what's stored, on read and on save: unknown keys and fields dropped, words and logos kept short. */
export function cleanNavLooks(v: unknown): NavLooks {
  const out: NavLooks = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, raw] of Object.entries(v as Record<string, unknown>).slice(0, 80)) {
    if (!KEY_RX.test(k) || !raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>, l: NavLook = {};
    const label = typeof r.label === "string" ? r.label.replace(/\s+/g, " ").trim().slice(0, 40) : "";
    if (label) l.label = label;
    if (typeof r.icon === "string" && ICON_RX.test(r.icon) && r.icon.length <= 40) l.icon = r.icon;
    else if (typeof r.emoji === "string" && r.emoji.trim() && [...r.emoji.trim()].length <= 8) l.emoji = r.emoji.trim();
    if (typeof r.color === "string" && NAV_COLORS.some((c) => c.key === r.color)) l.color = r.color;
    if (r.hidden === true) l.hidden = true;
    if (r.pin === true) l.pin = true;
    if (Object.keys(l).length) out[k] = l;
  }
  return out;
}

/** Pages that can never be hidden or deleted, so the dashboard can always be reached. */
export const NAV_LOCKED = ["/admin", "/admin/settings"];
