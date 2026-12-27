// Live cursors (app/api/cursors, components/site/cursorsEngine.ts): what a page sends and gets back.
/** a pointer sample: when (ms; the server's clock once stored), what it's over (`c:/s/slug/id` a card by its link, `s:<id>` a section,
 *  `f` the footer, `d` the page) and where on it, as shares of its width and height */
export type CursorPt = [t: number, key: string, rx: number, ry: number];
/** `name` and `av`: from their pass (Settings, Names and avatars) */
export type CursorRemote = { k: string; name?: string; av?: string; city: string; cc: string; kind: "mouse" | "phone"; owner: boolean; light: string; pts: CursorPt[] };
export type CursorView = { on: boolean; now: number; others: CursorRemote[] };
