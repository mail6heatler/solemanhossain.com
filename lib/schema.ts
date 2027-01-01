import { DEFAULT_SETTINGS } from "./settings";

type Q = (text: string, params?: unknown[]) => Promise<Record<string, any>[]>;

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (
    id INT PRIMARY KEY,
    data TEXT NOT NULL DEFAULT '{}',
    password_hash TEXT NOT NULL DEFAULT '',
    session_version INT NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS sections (
    id SERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    code TEXT NOT NULL DEFAULT '',
    nav_label TEXT NOT NULL DEFAULT '',
    nav_emoji TEXT NOT NULL DEFAULT '',
    eyebrow TEXT NOT NULL DEFAULT '',
    eyebrow_emoji TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    layout TEXT NOT NULL DEFAULT 'cards',
    emojis TEXT NOT NULL DEFAULT '',
    categories TEXT NOT NULL DEFAULT '',
    empty_text TEXT NOT NULL DEFAULT '',
    home_limit INT NOT NULL DEFAULT 6,
    sort INT NOT NULL DEFAULT 0,
    visible BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    section_id INT NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'post',
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '',
    links TEXT NOT NULL DEFAULT '[]',
    date_label TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '',
    mood TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    poll_options TEXT NOT NULL DEFAULT '[]',
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    sort INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS items_section_idx ON items(section_id, sort)`,
  // photos + videos per entry (JSON list; the first one is the cover). image_url stays as the first photo for link previews.
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS media TEXT NOT NULL DEFAULT '[]'`,
  // size and look controls (lib/contentStyle.ts); empty means it follows the level above
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS style TEXT NOT NULL DEFAULT '{}'`,
  // what a Boarding passes entry's pass says, and its note's tick lines (lib/tripPass.ts); empty means it's worked out
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS pass TEXT NOT NULL DEFAULT '{}'`,
  // what a Study shelf entry looks like and shows beyond its usual fields (lib/studyItem.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS study TEXT NOT NULL DEFAULT '{}'`,
  // which comic panel an entry gets and the word in its burst (lib/comicItem.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS comic TEXT NOT NULL DEFAULT '{}'`,
  // which object an entry gets on an Achievement wall, if the owner chose one (lib/awardItem.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS award TEXT NOT NULL DEFAULT '{}'`,
  // which page an entry is in a Scrapbook, if the owner chose one, and a ritual's ticked days (lib/scrapItem.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS scrap TEXT NOT NULL DEFAULT '{}'`,
  // which card a G1 note or a G2 window is, if the owner chose one (lib/cardLook.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS card TEXT NOT NULL DEFAULT '{}'`,
  // a G1 entry's full view: its layout, background, opening, pull quote and where its parts sit (lib/fullView.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS fv TEXT NOT NULL DEFAULT '{}'`,
  // boxes deleted from its card or full view in the live editor, so ＋ can bring them back (lib/partTrash.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS trash TEXT NOT NULL DEFAULT '[]'`,
  // which of the reaction bar's extra features this entry has switched on (lib/talk.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS talk TEXT NOT NULL DEFAULT '{}'`,
  // which boxes on its dashboard page are open, as last saved (lib/boxes.ts)
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS boxes TEXT NOT NULL DEFAULT '{}'`,
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS boxes TEXT NOT NULL DEFAULT '{}'`,
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS style TEXT NOT NULL DEFAULT '{}'`,
  `CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INT NOT NULL,
    data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    wants_public BOOLEAN NOT NULL DEFAULT FALSE,
    approved BOOLEAN NOT NULL DEFAULT FALSE,
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS votes (
    item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    voter TEXT NOT NULL,
    option INT NOT NULL,
    PRIMARY KEY (item_id, voter)
  )`,
  `CREATE TABLE IF NOT EXISTS stats_daily (
    day DATE PRIMARY KEY,
    visitors INT NOT NULL DEFAULT 0,
    views INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS section_views (
    day DATE NOT NULL,
    slug TEXT NOT NULL,
    n INT NOT NULL DEFAULT 0,
    PRIMARY KEY (day, slug)
  )`,
  // emoji reactions: one row per visitor per emoji per entry (random visitor id, like poll votes)
  // comments visitors leave on entries; voter and ip are only for slowing down spam, and are never sent back
  `CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    voter TEXT NOT NULL,
    ip TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    body TEXT NOT NULL,
    reply TEXT NOT NULL DEFAULT '',
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    hidden BOOLEAN NOT NULL DEFAULT FALSE,
    seen BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS comments_item_idx ON comments(item_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS comments_recent_idx ON comments(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS reactions (
    item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    voter TEXT NOT NULL,
    emoji TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (item_id, voter, emoji)
  )`,
  // reactions show up in the admin inbox until marked as seen
  // shares from a card's Share button: no names, only when, for the card's LIVE strip ("Someone shared this")
  `CREATE TABLE IF NOT EXISTS shares (id SERIAL PRIMARY KEY, item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE, voter TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE INDEX IF NOT EXISTS shares_item_idx ON shares(item_id, created_at DESC)`,
  // the news pop-up's numbers (lib/popnews.ts): how many saw each story and tapped its button, per day; no names, nothing about who
  // load-shedding mode (lib/power.ts, 2026-11-30): each open browser's last check-in (its city, device, whether it's in the dark, its light, when it
  // said "Current gese"), and the Power Station's log book, a line per cut (the switchboard's, or one visitor's own)
  `CREATE TABLE IF NOT EXISTS power_live (id TEXT PRIMARY KEY, city TEXT NOT NULL DEFAULT '', phone BOOLEAN NOT NULL DEFAULT false, dark BOOLEAN NOT NULL DEFAULT false, light TEXT NOT NULL DEFAULT '', gese_at TIMESTAMPTZ, own_log INT, at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS power_log (id SERIAL PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'site', cause TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), ended_at TIMESTAMPTZ, caught INT NOT NULL DEFAULT 0, lights TEXT NOT NULL DEFAULT '{}', reacts TEXT NOT NULL DEFAULT '{}')`,
  `CREATE TABLE IF NOT EXISTS popnews_stats (story TEXT NOT NULL, day DATE NOT NULL DEFAULT CURRENT_DATE, views INT NOT NULL DEFAULT 0, clicks INT NOT NULL DEFAULT 0, PRIMARY KEY (story, day))`,
  `ALTER TABLE reactions ADD COLUMN IF NOT EXISTS seen BOOLEAN NOT NULL DEFAULT FALSE`,
  `CREATE INDEX IF NOT EXISTS reactions_recent_idx ON reactions(created_at DESC)`,
  // who reacted, as they typed it (older reactions have no name)
  `ALTER TABLE reactions ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT ''`,
  // the sliding headline before a section can be hidden per section
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS ribbon BOOLEAN NOT NULL DEFAULT TRUE`,
  // how fast its row of cards slides (seconds per card; 0 follows the site's settings.rowSpeed), and which of the card buttons its cards show (2026-12-05)
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS row_speed REAL NOT NULL DEFAULT 0`,
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS bar TEXT NOT NULL DEFAULT '{}'`,
  `ALTER TABLE sections ADD COLUMN IF NOT EXISTS templates TEXT NOT NULL DEFAULT '[]'`,
  // "people here now": a random id per browser and when it last checked in (no names, no IPs)
  `CREATE TABLE IF NOT EXISTS presence (
    visitor TEXT PRIMARY KEY,
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  // Connect's chat as a real conversation (2026-11-19): each visitor's private key (stored as a hash), the owner's replies as rows of their own,
  // when the other side saw a message, the owner's emoji on a visitor's message, the owner's public reply on a wall note, and its hearts
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS conv TEXT`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS from_owner BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS react TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS wall_reply TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS hearts INT NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS messages_conv ON messages (conv)`,
  // when the owner last had the Inbox open, and which chat they're typing in (one row)
  `CREATE TABLE IF NOT EXISTS owner_live (
    id INT PRIMARY KEY,
    seen_at TIMESTAMPTZ,
    typing_conv TEXT NOT NULL DEFAULT '',
    typing_at TIMESTAMPTZ
  )`,
  // Changes to live content that must happen only once, however many times this list runs, so a later choice in the dashboard stands.
  `CREATE TABLE IF NOT EXISTS done_once (key TEXT PRIMARY KEY)`,
  // Settings → safety and security (lib/opsServer.ts, 2026-11-27): private values (two-step login, the private-mode password,
  // spam words, blocked visitors) never go in the settings document, which pages can show; backups, the recycle bin, settings history,
  // the login history and signed-in devices each have a table.
  `CREATE TABLE IF NOT EXISTS secrets (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '')`,
  // live cursors (app/api/cursors): one row per open page, its last ~2.5 s of pointer samples in server time
  `CREATE TABLE IF NOT EXISTS cursors (id TEXT PRIMARY KEY, page TEXT NOT NULL DEFAULT '/', city TEXT NOT NULL DEFAULT '', cc TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT 'mouse', owner BOOLEAN NOT NULL DEFAULT false, light TEXT NOT NULL DEFAULT '', pts TEXT NOT NULL DEFAULT '[]', at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS backups (id SERIAL PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), kind TEXT NOT NULL DEFAULT 'auto', size INT NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS bin (id SERIAL PRIMARY KEY, kind TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '', deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS settings_history (id SERIAL PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), label TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS login_log (id SERIAL PRIMARY KEY, at TIMESTAMPTZ NOT NULL DEFAULT NOW(), ok BOOLEAN NOT NULL DEFAULT false, ip_hash TEXT NOT NULL DEFAULT '', ip_hint TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(), device TEXT NOT NULL DEFAULT '', ip_hint TEXT NOT NULL DEFAULT '', revoked BOOLEAN NOT NULL DEFAULT false)`,
  // 2026-12-28: the dashboard signs itself out when its last tab closes or the device goes off (lib/auth.ts). `bye_at` is the closing word a tab
  // sends, `did` which known browser the session belongs to, and `devices` is the owner's own browsers, one of them the default.
  `ALTER TABLE sessions ADD COLUMN IF NOT EXISTS bye_at TIMESTAMPTZ`,
  `ALTER TABLE sessions ADD COLUMN IF NOT EXISTS did TEXT NOT NULL DEFAULT ''`,
  `CREATE TABLE IF NOT EXISTS devices (did TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', guess TEXT NOT NULL DEFAULT '', ip_hint TEXT NOT NULL DEFAULT '', main BOOLEAN NOT NULL DEFAULT false, signins INT NOT NULL DEFAULT 0, first_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  // Remember this browser (2026-12-29, lib/auth.ts): only a hash of the browser's own key, when it was last used, and wrong PINs in a row
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS key_hash TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS key_at TIMESTAMPTZ`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS pin_tries INT NOT NULL DEFAULT 0`,
  // fingerprint or face there (2026-12-29, lib/fingerprint.ts): the device's public key (it opens nothing by itself) and the question it's to sign
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_id TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_key TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_alg INT NOT NULL DEFAULT 0`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_n BIGINT NOT NULL DEFAULT 0`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_at TIMESTAMPTZ`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_ch TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE devices ADD COLUMN IF NOT EXISTS fp_ch_at TIMESTAMPTZ`,
  // the visitor log (2026-12-27, lib/visits.ts): a visitor is a browser (or several joined: `main` is the one they were joined into), a visit ends after
  // 30 minutes away, its steps are the sections and entries they were in and what they did, `pl` is one page load. Only the owner deletes from it.
  `CREATE TABLE IF NOT EXISTS visitors (id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', auto_name TEXT NOT NULL DEFAULT '', star BOOLEAN NOT NULL DEFAULT false, note TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '{}', ip TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', loc TEXT NOT NULL DEFAULT '', me BOOLEAN NOT NULL DEFAULT false, main TEXT NOT NULL DEFAULT '', first_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, vid TEXT NOT NULL, bid TEXT NOT NULL, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), secs REAL NOT NULL DEFAULT 0, src TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', dev TEXT NOT NULL DEFAULT '', here TEXT NOT NULL DEFAULT '', pl TEXT NOT NULL DEFAULT '', open BOOLEAN NOT NULL DEFAULT true)`,
  `CREATE INDEX IF NOT EXISTS visits_vid ON visits (vid, last_at DESC)`,
  `CREATE TABLE IF NOT EXISTS visit_steps (visit TEXT NOT NULL, pl TEXT NOT NULL, n INT NOT NULL, kind TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT NOW(), secs REAL NOT NULL DEFAULT 0, PRIMARY KEY (visit, pl, n))`,
  `CREATE TABLE IF NOT EXISTS visit_replays (visit TEXT NOT NULL, pl TEXT NOT NULL, n INT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT NOW(), page TEXT NOT NULL DEFAULT '/', w INT NOT NULL DEFAULT 0, h INT NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '', PRIMARY KEY (visit, pl, n))`,
  `CREATE TABLE IF NOT EXISTS vlinks (slug TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', dest TEXT NOT NULL DEFAULT '/', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  // the Terms box (2026-12-27, lib/terms.ts): the name and avatar a visitor came in with, every funny name ever given (so none is given twice), and
  // the records of agreement: `data` is the record as it was at that moment, `loc` how the location question ended, `hash` a fingerprint of both
  `ALTER TABLE visitors ADD COLUMN IF NOT EXISTS funny TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE visitors ADD COLUMN IF NOT EXISTS av TEXT NOT NULL DEFAULT ''`,
  // 2026-12-28: the owner pressed "they're a visitor again" on one of their own browsers, so signing in to the dashboard on it must not mark it "me" again
  `ALTER TABLE visitors ADD COLUMN IF NOT EXISTS notme BOOLEAN NOT NULL DEFAULT false`,
  `CREATE TABLE IF NOT EXISTS pass_names (name TEXT PRIMARY KEY)`,
  `CREATE TABLE IF NOT EXISTS agreements (id SERIAL PRIMARY KEY, vid TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT NOW(), name TEXT NOT NULL DEFAULT '', funny TEXT NOT NULL DEFAULT '', av TEXT NOT NULL DEFAULT '', ver INT NOT NULL DEFAULT 1, full_read BOOLEAN NOT NULL DEFAULT false, secs INT NOT NULL DEFAULT 0, loc TEXT NOT NULL DEFAULT '', data TEXT NOT NULL DEFAULT '', hash TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS agreements_vid ON agreements (vid, id DESC)`,
  // browsers the owner deleted (gone), or whose agreement was: they go through the Terms box again before they're recorded (lib/termsServer.ts)
  `CREATE TABLE IF NOT EXISTS terms_again (vid TEXT PRIMARY KEY, gone BOOLEAN NOT NULL DEFAULT false, at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  // each visitor's pass (the Terms box): the name and avatar others see, which they can change later in the footer's My pass; the agreement keeps the
  // ones it was signed with. What they do from here on keeps a copy: reactions (`shown`: given with a pass, so the name may be shown; older ones
  // were private and stay so), shares, comments and messages.
  `CREATE TABLE IF NOT EXISTS passes (vid TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', funny TEXT NOT NULL DEFAULT '', av TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `ALTER TABLE reactions ADD COLUMN IF NOT EXISTS av TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE reactions ADD COLUMN IF NOT EXISTS shown BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE shares ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE shares ADD COLUMN IF NOT EXISTS av TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS av TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS av TEXT NOT NULL DEFAULT ''`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('passes-from-agreements') ON CONFLICT DO NOTHING RETURNING key)
   INSERT INTO passes (vid, name, funny, av, at) SELECT DISTINCT ON (a.vid) a.vid, a.name, a.funny, a.av, a.at FROM agreements a, first
   WHERE a.vid <> '' AND NOT EXISTS (SELECT 1 FROM terms_again t WHERE t.vid = a.vid) ORDER BY a.vid, a.id DESC ON CONFLICT DO NOTHING`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS ip_hash TEXT NOT NULL DEFAULT ''`,
  // G2's new look, agreed with the owner on 2026-11-07. The old cards stay a choice under Section settings.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('made-windows') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'windows' WHERE slug = 'made' AND layout = 'cards' AND EXISTS (SELECT 1 FROM first)`,
  // G3's new look, agreed on 2026-11-07. The old photo trail stays a choice under Section settings.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('adventures-tickets') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'tickets' WHERE slug = 'adventures' AND layout = 'strip' AND EXISTS (SELECT 1 FROM first)`,
  // G4's new look, agreed on 2026-11-07. The old flip cards stay a choice under Section settings.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('influences-study') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'study' WHERE slug = 'influences' AND layout = 'list' AND EXISTS (SELECT 1 FROM first)`,
  // G5's new look, agreed on 2026-11-07. The old feed stream stays a choice under Section settings.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('feed-comic') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'comic' WHERE slug = 'feed' AND layout = 'stream' AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('growth-awards') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'awards' WHERE slug = 'growth' AND layout = 'timeline' AND EXISTS (SELECT 1 FROM first)`,
  // G7 and G8's new looks, agreed on 2026-11-11. The photo grid and the old Connect stay choices under Section settings.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('life-scrapbook') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'scrapbook' WHERE slug = 'life' AND layout = 'photos' AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('connect-chat') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET layout = 'chat' WHERE slug = 'connect' AND layout = 'connect' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-11-28: with G1's new sticker buttons the owner chose the Comment button on all of G1's cards, so their comments are switched on once
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g1-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'me') AND EXISTS (SELECT 1 FROM first)`,
  // 2026-11-28: the same for G2's windows, the owner's choice when G2 got the sticker buttons
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g2-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'made') AND EXISTS (SELECT 1 FROM first)`,
  // and for G3's boarding passes, following the owner's choice for G1 and G2
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'adventures') AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g4-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'influences') AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g5-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'feed') AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'growth') AND EXISTS (SELECT 1 FROM first)`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-comments-on') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET talk = ((CASE WHEN talk LIKE '{%' THEN talk::jsonb ELSE '{}'::jsonb END) || '{"comments": true}'::jsonb)::text
   WHERE section_id IN (SELECT id FROM sections WHERE slug = 'life') AND EXISTS (SELECT 1 FROM first)`,
  // 2026-11-30: the owner wants the load-shedding light tray hidden from visitors unless they press Show on the Power Station.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('power-tray-off') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE secrets SET value = ((value::jsonb) || '{"trayOn": false}'::jsonb)::text WHERE key = 'power' AND value LIKE '{%' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-11-19: the owner asked for the hero photo back where it hung (it had been dragged up past the top edge in the editor).
  `WITH first AS (INSERT INTO done_once (key) VALUES ('hero-photo-reset') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE settings SET data = (data::jsonb #- '{heroDesign,parts,photo}')::text WHERE data LIKE '{%' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-11-19: the role chips had been dragged to 2x and the Résumé buttons narrowed; the owner asked for the hero's sizes to be redone, so its saved sizes go
  `WITH first AS (INSERT INTO done_once (key) VALUES ('hero-parts-reset-2') ON CONFLICT DO NOTHING RETURNING key)
  UPDATE settings SET data = (data::jsonb #- '{heroDesign,parts}')::text WHERE data LIKE '{%' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-22: the owner asked for the Achievement wall's three test cards to go (A hard season, ABCD, EFGH), before their LinkedIn cards
  // are added. Each goes to the Recycle bin first, as the dashboard's Delete does (binItems), so Put back still works; matched by id and title.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-test-cards-out') ON CONFLICT DO NOTHING RETURNING key),
   gone AS (SELECT i.* FROM items i JOIN sections s ON s.id = i.section_id
     WHERE s.slug = 'growth' AND EXISTS (SELECT 1 FROM first)
       AND ((i.id = 10 AND i.title = 'A hard season') OR (i.id = 14 AND i.title = 'ABCD') OR (i.id = 15 AND i.title = 'EFGH'))),
   binned AS (INSERT INTO bin (kind, label, data)
     SELECT 'entry', g.title, json_build_object(
       'items', json_build_array(row_to_json(g)),
       'comments', COALESCE((SELECT json_agg(c) FROM comments c WHERE c.item_id = g.id), '[]'::json),
       'reactions', COALESCE((SELECT json_agg(r) FROM reactions r WHERE r.item_id = g.id), '[]'::json),
       'votes', COALESCE((SELECT json_agg(v) FROM votes v WHERE v.item_id = g.id), '[]'::json))::text
     FROM gone g RETURNING id)
   DELETE FROM items WHERE id IN (SELECT id FROM gone)`,
  // 2026-12-22: the owner said "go" on the Achievement wall from their LinkedIn profile (PROGRESS.md). The section gets "Research & publications" (the new
  // research paper page) and "Education" among its subsections, and the line under its title changes only if it's still the starter's.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-linkedin-section') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET
     categories = concat_ws(', ', CASE WHEN categories ILIKE '%research%' THEN NULL ELSE 'Research & publications' END, NULLIF(categories, ''), CASE WHEN categories ILIKE '%education%' THEN NULL ELSE 'Education' END),
     subtitle = CASE WHEN subtitle = 'A running timeline of wins, certificates, lessons, and the hard seasons too.' THEN '1 IEEE paper · 100 LeetCode problems · marathon medals · and counting.' ELSE subtitle END
   WHERE slug = 'growth' AND layout = 'awards' AND EXISTS (SELECT 1 FROM first)`,
  // the empty test card titled "Skills & certifications" goes to the Recycle bin, as the three before it did
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-test-card-19-out') ON CONFLICT DO NOTHING RETURNING key),
   gone AS (SELECT i.* FROM items i JOIN sections s ON s.id = i.section_id
     WHERE s.slug = 'growth' AND EXISTS (SELECT 1 FROM first) AND i.id = 19 AND i.title = 'Skills & certifications' AND i.body = '' AND i.media = '[]'),
   binned AS (INSERT INTO bin (kind, label, data)
     SELECT 'entry', g.title, json_build_object(
       'items', json_build_array(row_to_json(g)),
       'comments', COALESCE((SELECT json_agg(c) FROM comments c WHERE c.item_id = g.id), '[]'::json),
       'reactions', COALESCE((SELECT json_agg(r) FROM reactions r WHERE r.item_id = g.id), '[]'::json),
       'votes', COALESCE((SELECT json_agg(v) FROM votes v WHERE v.item_id = g.id), '[]'::json))::text
     FROM gone g RETURNING id)
   DELETE FROM items WHERE id IN (SELECT id FROM gone)`,
  // the two real cards: Research Assistant's spelling, and Data Officer's story, tags, place and start, each only where it's still empty; both take their place in the order
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-linkedin-fix') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items SET
     title = CASE WHEN id = 13 AND title = 'Research Assitant' THEN 'Research Assistant' ELSE title END,
     body = CASE WHEN id = 9 AND body = '' THEN 'Managing the company’s data and products by analysing its resources. Spreadsheets fear me now.' ELSE body END,
     tags = CASE WHEN id = 9 AND tags = '' THEN 'Data Analysis, Data Visualization' ELSE tags END,
     location = CASE WHEN id = 9 AND location = '' THEN 'Dhaka' ELSE location END,
     award = CASE WHEN id = 9 THEN ((CASE WHEN award LIKE '{%' THEN award ELSE '{}' END)::jsonb || jsonb_build_object('still', true,
       'start', COALESCE(NULLIF((CASE WHEN award LIKE '{%' THEN award ELSE '{}' END)::jsonb ->> 'start', ''), 'February 2026')))::text ELSE award END,
     sort = CASE WHEN id = 9 THEN 3 ELSE 9 END
   WHERE EXISTS (SELECT 1 FROM first) AND section_id IN (SELECT id FROM sections WHERE slug = 'growth')
     AND ((id = 9 AND title ILIKE 'Data Officer%') OR (id = 13 AND title ILIKE 'Research Ass%'))`,
  // the new cards, in the order the owner approved: the paper first, school last. Facts only from their LinkedIn profile and what they said; the front page's
  // WINNER stamp is taken off the Capstone card (part size hd), because nobody said it won.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-linkedin-cards') ON CONFLICT DO NOTHING RETURNING key),
   sec AS (SELECT id FROM sections WHERE slug = 'growth' AND layout = 'awards' AND EXISTS (SELECT 1 FROM first) LIMIT 1)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, sort, award, card, talk)
   SELECT sec.id, v.category, 'post', v.title, v.subtitle, v.body, v.tags, v.links, v.date_label, '', v.mood, v.location, v.sort, v.award, v.card, '{"comments": true}'
   FROM sec, (VALUES
     ('Research & publications', 'Hybrid 3D-CNN and Vision Transformer Framework for Multi-Class Retinal Disease Classification',
      'A hybrid of a 3D-CNN and a Vision Transformer that sorts retinal diseases from eye scans.',
      'My first published research paper 🎓 Part of IEEE BECITHCON 2025 in Dhaka, now in IEEE Xplore. It reads eye scans better than I read my own handwriting. It still can’t make coffee.',
      'Deep Learning, Computer Vision, Vision Transformer, Medical AI', '[{"label": "Read the paper", "url": "https://www.researchgate.net/publication/404670768_Hybrid_3D-CNN_and_Vision_Transformer_Framework_for_Multi-Class_Retinal_Disease_Classification"}]',
      'November 2025', 'excited', 'Dhaka', 1, '{"authors": "Soleman Hossain et al.", "venue": "IEEE BECITHCON 2025 · IEEE Xplore"}', '{}'),
     ('Skills & certifications', 'IEEE BECITHCON 2025', 'Where the retinal disease paper met the world',
      'The 2025 IEEE International Conference on Biomedical Engineering, Computer and Information Technology for Health, in Dhaka: the home of my first published paper.',
      'IEEE, Research, Conference', '[]', 'November 2025', 'happy', 'Dhaka', 2, '{"issuer": "IEEE BECITHCON", "issued": "November 2025"}', '{}'),
     ('Skills & certifications', 'NASA Space Apps Challenge 2026', 'A hackathon run by NASA. Sleep was optional.',
      'One weekend, one team and a real challenge set by NASA, at the International Space Apps Challenge. Coffee was the main fuel. Rockets were not involved (sadly).',
      'Hackathon, Space, Teamwork', '[]', '2026', 'excited', '', 4, '{"issuer": "NASA International Space Apps Challenge", "issued": "2026"}', '{}'),
     ('Education', 'CSE Student at North South University', 'Bachelor’s degree, Computer Science',
      'Student by day, wannabe AI wizard by night. My brain is 70% Python, 20% Java/C and 10% “why won’t this model converge?!”',
      'Machine Learning, Deep Learning, Python, Java, C', '[]', 'Now', 'happy', 'Dhaka', 5, '{"look": "id", "position": "CSE Student", "company": "North South University", "still": true}', '{}'),
     ('Wins & lessons', 'NSU Capstone Project Showcase', 'The final boss of a CSE degree, defeated in public',
      'The capstone is the last and biggest project of a CSE degree at North South University, and the Showcase is where every team shows theirs off. Big project, bigger fun.',
      'Capstone, CSE, Teamwork', '[]', '', 'happy', 'North South University', 6, '{"by": "North South University"}', '{"parts": {"sticker": {"hd": 1}}}'),
     ('Hall of fame', 'Marathon Medals', 'Earned one kilometre at a time',
      'Every medal here was earned on foot. My legs filed a complaint; the medals overruled it. 🏅',
      'Running, Fitness, Endurance', '[]', '', 'excited', '', 7, '{}', '{}'),
     ('Skills & certifications', 'LeetCode Century: 100 Problems Solved', 'One accepted answer at a time',
      '100 problems down. Times I asked “why won’t this pass?”: lost count.',
      'Problem Solving, Algorithms, Data Structures', '[]', '', 'calm', '', 8, '{"issuer": "LeetCode"}', '{}'),
     ('Education', 'Student at Cambrian School & College', '',
      'Where the curiosity started, long before the neural networks.',
      '', '[]', '', 'reflective', 'Dhaka', 10, '{"look": "plate", "position": "Student", "company": "Cambrian School & College"}', '{}')
   ) AS v(category, title, subtitle, body, tags, links, date_label, mood, location, sort, award, card)`,
  // 2026-12-22, the owner's "go" on the pictures plan: each card gets its pictures (uploaded to Blob storage as media/…, privacy-blurred, location data stripped)
  // and what the pictures told (co-authors, NASA Space Apps Dhaka 2nd Runner-Up with Team Polaris, the capstone's title and team, the half marathon, LeetCode's
  // numbers). Words change only where they're still what the step of the same day wrote, so the owner's own edits stay; pictures go only on a card with none.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-pictures') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET
     title = CASE WHEN i.title = v.t_o THEN v.t_n ELSE i.title END,
     subtitle = CASE WHEN i.subtitle = v.s_o THEN v.s_n ELSE i.subtitle END,
     body = CASE WHEN i.body = v.b_o THEN v.b_n ELSE i.body END,
     category = CASE WHEN i.category = v.cat_o THEN v.cat_n ELSE i.category END,
     status = CASE WHEN i.status = v.st_o THEN v.st_n ELSE i.status END,
     date_label = CASE WHEN i.date_label = v.d_o THEN v.d_n ELSE i.date_label END,
     location = CASE WHEN i.location = v.loc_o THEN v.loc_n ELSE i.location END,
     tags = CASE WHEN i.tags = v.tags_o THEN v.tags_n ELSE i.tags END,
     links = CASE WHEN i.links = v.links_o THEN v.links_n ELSE i.links END,
     media = CASE WHEN v.media_n IS NOT NULL AND i.media IN ('[]', '') THEN v.media_n ELSE i.media END,
     award = (CASE WHEN i.id = 13
       THEN v.award_p::jsonb || COALESCE((SELECT jsonb_object_agg(k, x) FROM jsonb_each(CASE WHEN i.award LIKE '{%' THEN i.award::jsonb ELSE '{}'::jsonb END) AS e(k, x) WHERE x <> '""'::jsonb), '{}'::jsonb)
       ELSE (CASE WHEN i.award LIKE '{%' THEN i.award ELSE '{}' END)::jsonb || v.award_p::jsonb END)::text,
     card = CASE WHEN v.card_n IS NULL OR i.card NOT LIKE '{%' THEN i.card WHEN i.card::jsonb = '{"parts":{"sticker":{"hd":1}}}'::jsonb THEN v.card_n ELSE i.card END,
     sort = v.sort_n
   FROM (VALUES
     (76, NULL::text, NULL::text, NULL::text, NULL::text, 'My first published research paper 🎓 Part of IEEE BECITHCON 2025 in Dhaka, now in IEEE Xplore. It reads eye scans better than I read my own handwriting. It still can’t make coffee.', 'My first published research paper 🎓 Presented at the 4th IEEE BECITHCON 2025 at Eastern University, Dhaka, and now in IEEE Xplore, written with S. T. A. Mahmud Tonmoy, Sihab Mahmud, M Shamimul Haque Mondal Shimul and Riasat Khan. It reads eye scans better than I read my own handwriting. It still can’t make coffee.', NULL::text, NULL::text, NULL::text, NULL::text, 'November 2025', '29–30 November 2025', 'Dhaka', 'Eastern University, Dhaka', NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, '{"authors": "Soleman Hossain, S. T. A. Mahmud Tonmoy, Sihab Mahmud, M Shamimul Haque Mondal Shimul, Riasat Khan"}', NULL::text, 1),
     (77, NULL::text, NULL::text, 'Where the retinal disease paper met the world', 'Certificate of Appreciation for paper PID 95', NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, 'Dhaka', 'Eastern University, Dhaka', NULL::text, NULL::text, NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/ieee-becithcon-2025-certificate-RkjLOvoo0ztNmzH5rA6QjOWI9JZo9h.jpg", "type": "image"}]', '{"issuer": "IEEE BECITHCON 2025"}', NULL::text, 2),
     (78, 'NASA Space Apps Challenge 2026', '2nd Runner-Up at NASA Space Apps Dhaka 2026', 'A hackathon run by NASA. Sleep was optional.', 'Team Polaris', 'One weekend, one team and a real challenge set by NASA, at the International Space Apps Challenge. Coffee was the main fuel. Rockets were not involved (sadly).', 'Team Polaris took 2nd Runner-Up at NASA Space Apps Dhaka, the local event of the 2026 NASA Space Apps Challenge. Two days, one real NASA challenge, a stage, a trophy and a very happy team. Sleep was optional. 🚀', 'Skills & certifications', 'Wins & lessons', '', '2nd Runner-Up', '2026', '13–14 November 2026', '', 'Dhaka', 'Hackathon, Space, Teamwork', 'Hackathon, Space, Teamwork, Team Polaris', NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nasa-2nd-runner-up-stage-N7rRDnuJy9xjGwIY8t8fMpgOctPlUi.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nasa-team-polaris-6NWkpu1UlDqt7pmeU9fUnwypEaV1hO.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nasa-runner-up-plaque-N6iDHovgKqcRFGMf2P7z4vr4mXEKgy.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nasa-award-ceremony-5SdZOrUtnqzHWjW9ujUUXjQmOtTVWK.jpg", "type": "image"}]', '{"by": "NASA Space Apps Challenge · Dhaka", "issuer": "", "issued": ""}', NULL::text, 3),
     (9, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/portrait-data-officer-uTwoEeo9AXYYHi6B0IU7ZCR089EmC5.jpg", "type": "image"}]', '{}', NULL::text, 5),
     (79, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/portrait-nsu-student-Etb11rlukGCwWJCunjZGuWsNXBCIm1.jpg", "type": "image"}]', '{"look": "student", "position": "Undergrad Student", "dept": "CSE", "company": "North South University", "still": true}', NULL::text, 6),
     (80, 'NSU Capstone Project Showcase', 'A Systematic Computational Analysis of Historical Text Sources Using Modern Digital Processing Tools', 'The final boss of a CSE degree, defeated in public', 'Our CSE capstone: finding matching historical manuscript images with structural similarity (SSIM) and a FAISS index.', 'The capstone is the last and biggest project of a CSE degree at North South University, and the Showcase is where every team shows theirs off. Big project, bigger fun.', 'Shown at NSU’s ECE Capstone Design Project Showcase: the final and biggest project of a CSE degree, and a great fun day. Built with Sihab Mahmud and Durjoy Barua, supervised by Dr. Mohammad Ashrafuzzaman Khan. 🎓', 'Wins & lessons', 'Research & publications', '', 'Showcased', NULL::text, NULL::text, NULL::text, NULL::text, 'Capstone, CSE, Teamwork', 'Capstone, Image Processing, SSIM, FAISS', NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/capstone-poster-Dj47Vyl0uebkCLBrorxb5OkxublK2W.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/capstone-showcase-2fHhWycEacImyvG98frSz1s0dA0s4Q.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/capstone-team-pVToR8buA1Adqkqo3Ix0dXAK2OE28Q.jpg", "type": "image"}]', '{"look": "paper", "authors": "Soleman Hossain, Sihab Mahmud, Durjoy Barua", "venue": "ECE Capstone Design Project Showcase · North South University", "by": ""}', '{}', 7),
     (81, 'Marathon Medals', 'Inspiring Bangladesh Half Marathon 2026', 'Earned one kilometre at a time', '21.1 km, one medal, zero regrets', 'Every medal here was earned on foot. My legs filed a complaint; the medals overruled it. 🏅', 'Ran all 21.1 km of the Inspiring Bangladesh Half Marathon 2026 and crossed the line with the medal round my neck. My legs filed a complaint; the medal overruled it. 🏅', 'Hall of fame', 'Wins & lessons', '', 'Finisher', '', '2026', NULL::text, NULL::text, 'Running, Fitness, Endurance', 'Running, Half Marathon, Fitness', NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/half-marathon-2026-finisher-npXHCIWvVCpGW6iYbl4U1jTONjUD6P.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/half-marathon-2026-medal-knfKt6KAICq6Lc5kxZiNOpCk3vOYPb.jpg", "type": "image"}, {"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/marathon-medal-selfie-98SknKekAiD7KzXq3bqyKcH4gFdn6F.jpg", "type": "image"}]', '{"by": "Inspiring Bangladesh Half Marathon"}', NULL::text, 8),
     (82, NULL::text, NULL::text, 'One accepted answer at a time', '37 easy · 56 medium · 7 hard', '100 problems down. Times I asked “why won’t this pass?”: lost count.', '100 problems solved, with 391 submissions over 210 active days in a year, a best streak of 24 days and the 200 Days Badge 2026. Times I asked “why won’t this pass?”: lost count.', NULL::text, NULL::text, NULL::text, NULL::text, '', '2026', NULL::text, NULL::text, NULL::text, NULL::text, '[]', '[{"label": "My LeetCode", "url": "https://leetcode.com/u/thedaddycoder/"}]', '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/leetcode-100-solved-FS8JdCJar2yDOHfaF356JOtcyLTSog.jpg", "type": "image"}]', '{"issued": "2026"}', NULL::text, 9),
     (13, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nsu-campus-AgLk8uIAyS30RwRuPFYDhymg7v6ZS5.jpg", "type": "image"}]', '{"company": "North South University"}', NULL::text, 10)
   ) AS v(id, t_o, t_n, s_o, s_n, b_o, b_n, cat_o, cat_n, st_o, st_n, d_o, d_n, loc_o, loc_n, tags_o, tags_n, links_o, links_n, media_n, award_p, card_n, sort_n)
   WHERE i.id = v.id::int AND EXISTS (SELECT 1 FROM first) AND i.section_id IN (SELECT id FROM sections WHERE slug = 'growth')`,
  // and NASA Space Apps' certificate as a card of its own beside the win, as IEEE's sits beside the paper
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-nasa-cert') ON CONFLICT DO NOTHING RETURNING key),
   sec AS (SELECT id FROM sections WHERE slug = 'growth' AND layout = 'awards' AND EXISTS (SELECT 1 FROM first) LIMIT 1)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, sort, award, card, talk, media)
   SELECT sec.id, 'Skills & certifications', 'post', 'NASA Space Apps Dhaka 2026: Certificate of Achievement', '2nd Runner-Up · Team Polaris',
     'In recognition of being part of the 2nd Runner-Up team at NASA Space Apps Dhaka, a local event of the 2026 NASA Space Apps Challenge.',
     'NASA, Hackathon, Certificate', '[]', '13–14 November 2026', '', 'happy', 'Dhaka', 4, '{"issuer": "NASA Space Apps Challenge · Dhaka", "issued": "November 2026"}', '{}', '{"comments": true}',
     '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nasa-space-apps-2026-certificate-42SB4VjD4mSZWKkVjJ914BJapLvlha.jpg", "type": "image"}]'
   FROM sec`,
  // the line under the wall's title, if it's still the one written this morning
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-subtitle-2') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE sections SET subtitle = '1 IEEE paper · NASA Space Apps 2nd Runner-Up · 100 LeetCode problems · a half marathon · and counting.'
   WHERE slug = 'growth' AND subtitle = '1 IEEE paper · 100 LeetCode problems · marathon medals · and counting.' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-22, the owner: "point the footer LinkedIn to my profile". The footer's links are Connect's links (settings.socials): the LinkedIn one, if it's
  // still the starter's empty https://linkedin.com/in/, gets their profile; with no LinkedIn link at all, one is added. Their own links stay as they are.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('linkedin-profile') ON CONFLICT DO NOTHING RETURNING key),
   cur AS (SELECT CASE WHEN jsonb_typeof(data::jsonb -> 'socials') = 'array' THEN data::jsonb -> 'socials'
       ELSE '[{"label": "Email", "url": "mailto:you@example.com", "icon": "mail"}, {"label": "LinkedIn", "url": "https://linkedin.com/in/", "icon": "brand-linkedin"}, {"label": "GitHub", "url": "https://github.com/", "icon": "brand-github"}]'::jsonb END AS a
     FROM settings WHERE id = 1 AND data LIKE '{%' AND EXISTS (SELECT 1 FROM first)),
   fixed AS (SELECT (SELECT COALESCE(jsonb_agg(CASE WHEN (lower(e ->> 'label') = 'linkedin' OR e ->> 'icon' = 'brand-linkedin')
         AND rtrim(regexp_replace(COALESCE(e ->> 'url', ''), '^(https?://)?(www\.)?', ''), '/') IN ('', 'linkedin.com/in', 'linkedin.com')
       THEN jsonb_set(e, '{url}', '"https://www.linkedin.com/in/solemanhossain"') ELSE e END ORDER BY o), '[]'::jsonb)
     FROM jsonb_array_elements(cur.a) WITH ORDINALITY AS t(e, o)) AS a FROM cur),
   final AS (SELECT CASE WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(fixed.a) AS x(e) WHERE lower(e ->> 'label') = 'linkedin' OR e ->> 'icon' = 'brand-linkedin' OR e ->> 'url' ILIKE '%linkedin.com%')
       THEN fixed.a ELSE fixed.a || '[{"label": "LinkedIn", "url": "https://www.linkedin.com/in/solemanhossain", "icon": "brand-linkedin"}]'::jsonb END AS a FROM fixed)
   UPDATE settings SET data = jsonb_set(data::jsonb, '{socials}', (SELECT a FROM final))::text WHERE id = 1 AND EXISTS (SELECT 1 FROM final)`,
  // 2026-12-22, the owner: "remove the pic from tk group and nsu rfid card", with a cartoon in their place (AwardToon.tsx) until they upload one:
  // the Data Officer's portrait (9) and the NSU student card's (79); the Research Assistant card keeps its campus photo.
  // Only the two pictures added this morning come off; anything else on those entries, or a picture they've put there since, stays.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-toon-photos') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET media = (SELECT COALESCE(jsonb_agg(e ORDER BY o), '[]'::jsonb) FROM jsonb_array_elements(i.media::jsonb) WITH ORDINALITY AS t(e, o) WHERE (e ->> 'url') IS DISTINCT FROM v.url)::text
   FROM (VALUES
     (9, 'https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/portrait-data-officer-uTwoEeo9AXYYHi6B0IU7ZCR089EmC5.jpg'),
     (79, 'https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/portrait-nsu-student-Etb11rlukGCwWJCunjZGuWsNXBCIm1.jpg')
   ) AS v(id, url)
   WHERE i.id = v.id AND EXISTS (SELECT 1 FROM first) AND i.media LIKE '[%' AND strpos(i.media, v.url) > 0 AND i.section_id IN (SELECT id FROM sections WHERE slug = 'growth')`,
  // the same day, the owner said "do it" to the Research Assistant card (13, a staff card at NSU) getting Mini Shourobh too: its campus photo comes off
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-toon-ra') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET media = (SELECT COALESCE(jsonb_agg(e ORDER BY o), '[]'::jsonb) FROM jsonb_array_elements(i.media::jsonb) WITH ORDINALITY AS t(e, o) WHERE (e ->> 'url') IS DISTINCT FROM v.url)::text
   FROM (VALUES (13, 'https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/nsu-campus-AgLk8uIAyS30RwRuPFYDhymg7v6ZS5.jpg')) AS v(id, url)
   WHERE i.id = v.id AND EXISTS (SELECT 1 FROM first) AND i.media LIKE '[%' AND strpos(i.media, v.url) > 0 AND i.section_id IN (SELECT id FROM sections WHERE slug = 'growth')`,
  // 2026-12-22, the owner's "go" on filling G3 Adventures and G7 Life from their checklist (PROGRESS.md): first the old test cards of both go to the
  // Recycle bin, as the dashboard's Delete does, matched by id and title (G3: Cox's Bazar, Ober the train, Blank, Scuba Diving, Bucket list;
  // G7: My Photo, I am a Gypsy but, I believe In Islam, Here we go)
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3g7-old-cards-out') ON CONFLICT DO NOTHING RETURNING key),
   gone AS (SELECT i.* FROM items i JOIN sections s ON s.id = i.section_id WHERE EXISTS (SELECT 1 FROM first)
     AND ((s.slug = 'adventures' AND (i.id, i.title) IN ((5, 'Cox''s Bazar'), (25, 'Ober the train'), (31, 'Blank'), (34, 'Scuba Diving'), (35, 'Bucket list')))
       OR (s.slug = 'life' AND (i.id, i.title) IN ((46, 'My Photo'), (47, 'I am a Gypsy but'), (49, 'I believe In Islam'), (50, 'Here we go'))))),
   binned AS (INSERT INTO bin (kind, label, data)
     SELECT 'entry', g.title, json_build_object(
       'items', json_build_array(row_to_json(g)),
       'comments', COALESCE((SELECT json_agg(c) FROM comments c WHERE c.item_id = g.id), '[]'::json),
       'reactions', COALESCE((SELECT json_agg(r) FROM reactions r WHERE r.item_id = g.id), '[]'::json),
       'votes', COALESCE((SELECT json_agg(v) FROM votes v WHERE v.item_id = g.id), '[]'::json))::text
     FROM gone g RETURNING id)
   DELETE FROM items WHERE id IN (SELECT id FROM gone)`,
  // G3's nine cards along the route. Facts only from what the owner said (places visited, rides taken, Bhai brothers' journey home); dates are left
  // for them to fill in. Those waiting for photos start hidden and are switched on when their photos are added. Each pass's vehicle is set by hand.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-cards') ON CONFLICT DO NOTHING RETURNING key),
   sec AS (SELECT id FROM sections WHERE slug = 'adventures' AND layout = 'tickets' AND EXISTS (SELECT 1 FROM first) LIMIT 1)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, sort, visible, pass, talk)
   SELECT sec.id, v.category, 'post', v.title, v.subtitle, v.body, v.tags, '[]', '', v.status, v.mood, v.location, v.sort, v.visible, v.pass, '{"comments": true}'
   FROM sec, (VALUES
     ('Bucket list', 'Bucket list', 'Things I want to try before I die', 'Dreams first, tickets later. One tick at a time.',
      'Dreams, Adventure', '', 'excited', '', 1, true,
      '{"vehicle": "balloon", "ticks": [{"text": "Sky diving", "done": false}, {"text": "Bungee jumping", "done": false}, {"text": "Scuba diving", "done": false}, {"text": "Run a full 42 km marathon", "done": false}, {"text": "Trek to Keokradong", "done": false}, {"text": "Sunrise above the clouds at Sajek", "done": false}, {"text": "Camp a night on Saint Martin’s Island", "done": false}, {"text": "Watch Messi play live", "done": false}, {"text": "See a real rocket launch", "done": false}, {"text": "Visit all 8 divisions of Bangladesh", "done": false}]}'),
     ('Expeditions', 'Kaptai', 'The lake in the hills of Rangamati', 'Blue water folded between green hills: Kaptai Lake, the biggest man-made lake in Bangladesh. Been there, and the photos prove it.',
      'Lake, Hills, Rangamati', 'Visited', 'calm', 'Kaptai, Rangamati', 2, false, '{"vehicle": "boat"}'),
     ('Expeditions', 'Devotakhum', 'Bandarban’s hidden green canyon', 'A narrow emerald pool between tall rock walls, deep in the Bandarban hills. One of the most beautiful places in Bangladesh, and I went.',
      'Canyon, Hills, Bandarban', 'Visited', 'excited', 'Bandarban', 3, false, '{"vehicle": "boat"}'),
     ('Expeditions', 'Cox’s Bazar', 'The longest beach I’ve ever walked', 'Over 120 km of unbroken sand along the Bay of Bengal: the longest natural sea beach in the world.',
      'Beach, Sea', 'Visited', 'calm', 'Cox’s Bazar', 4, false, '{"vehicle": "bus"}'),
     ('Dhaka rides', 'Dhaka Local Bus', 'Chaotic class · standing room only', 'No timetable, no fixed stops, a helper hanging off the door shouting the route, and somehow everyone gets there. Every ride on a Dhaka local bus is an adventure.',
      'Dhaka, Local bus, Chaos', '', 'excited', 'Dhaka', 5, true,
      '{"vehicle": "bus", "from": "Any stop", "fromCode": "ANY", "to": "Hopefully my stop", "toCode": "HMS", "seat": "Standing", "flight": "LOCAL", "report": "Whenever", "depart": "Already moving", "journey": "Nobody knows"}'),
     ('Dhaka rides', 'Dhaka Metro Rail', 'Smooth class · MRT Line 6', 'Air-conditioned, on time and above the traffic: the ride that makes Dhaka feel like the future. The calm after the local bus.',
      'Dhaka, Metro Rail', '', 'calm', 'Dhaka', 6, true,
      '{"vehicle": "train", "from": "Uttara North", "fromCode": "UTN", "to": "Motijheel", "toCode": "MTJ", "seat": "Any free", "flight": "MRT-6", "name": "Metro ticket", "journey": "No traffic"}'),
     ('Quest chronicles', 'Train surfing', 'Riding on the roof of a train', 'The wind, the open sky and the tracks rushing by below. Did it, and I’ll remember it forever. (Please don’t try this at home.)',
      'Train, Adrenaline', 'Done', 'excited', '', 7, false, '{"vehicle": "train"}'),
     ('Moments', 'Bhai brothers travelling back home', 'A journey back home', 'My Bhai brothers on the way back home. Some journeys are about the people, not the place.',
      'Family, Brothers, Home', '', 'happy', '', 8, false, '{"vehicle": "bus"}'),
     ('Expeditions', 'Sajek Valley', 'The valley above the clouds', 'High in the Rangamati hills, where the clouds roll in below you at sunrise. Next on the list.',
      'Hills, Clouds, Rangamati', 'Next destination', 'excited', 'Sajek, Rangamati', 9, true, '{"vehicle": "balloon"}')
   ) AS v(category, title, subtitle, body, tags, status, mood, location, sort, visible, pass)`,
  // G7's scrapbook in the order of the owner's life. Where they've lived and their habit days are their own words (Bhatiary, Sitakunda, Chattogram from
  // birth to 2021; Bashundhara R/A since 2022; gym and office every day but Friday); the photo pages start hidden until their photos are added.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-cards') ON CONFLICT DO NOTHING RETURNING key),
   sec AS (SELECT id FROM sections WHERE slug = 'life' AND layout = 'scrapbook' AND EXISTS (SELECT 1 FROM first) LIMIT 1)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, sort, visible, scrap, talk)
   SELECT sec.id, v.category, 'post', v.title, v.subtitle, v.body, v.tags, '[]', v.date_label, '', v.mood, v.location, v.sort, v.visible, v.scrap, '{"comments": true}'
   FROM sec, (VALUES
     ('Random snapshots', 'Little me', 'Childhood pictures', 'Before the beard, the code and the gym: the original version.', 'Childhood', '', 'happy', '', 1, false, '{}'),
     ('Where I’ve lived', 'Bhatiary, Sitakunda', 'Where it all started', 'Where I was born and grew up, in the hills of Sitakunda, Chattogram. Home from day one until 2021.', 'Home, Chattogram', 'Birth – 2021', 'reflective', 'Bhatiary, Sitakunda, Chattogram', 2, true, '{}'),
     ('Photo diary', 'My childhood friend', 'Friends since we were small', 'We grew up together. Some friendships come with the childhood photos to prove it.', 'Friends, Childhood', '', 'happy', '', 3, false, '{}'),
     ('Photo diary', 'College days', 'And the college friends who made them', 'The best part of college was never the classes. It was these people.', 'College, Friends', '', 'happy', '', 4, false, '{}'),
     ('Where I’ve lived', 'Bashundhara R/A, Dhaka', 'Home now', 'Dhaka life since 2022: close to NSU, close to friends, and never quite quiet.', 'Home, Dhaka', '2022 – now', 'calm', 'Bashundhara R/A, Dhaka', 5, true, '{}'),
     ('Random snapshots', 'NSU concerts', 'Loud music, louder friends', 'Concert nights at North South University with my friends.', 'NSU, Concerts, Friends', '', 'excited', 'North South University', 6, false, '{}'),
     ('Photo diary', 'Wicked moments in NSU classes', 'The lessons nobody wrote down', 'Some lessons came from the lecture. The best memories came from everything else happening in the room.', 'NSU, Classes, Friends', '', 'happy', 'North South University', 7, false, '{}'),
     ('Random snapshots', 'Turf with Bhai brothers', 'Football nights', 'Football on the turf with my Bhai brothers. Nobody admits who lost.', 'Football, Brothers', '', 'excited', '', 8, false, '{}'),
     ('Random snapshots', 'Bashundhara night-outs', 'Never planned, always fun', 'Random nights out around Bashundhara R/A, the kind that start with “just a quick tea”.', 'Friends, Night out', '', 'excited', 'Bashundhara R/A, Dhaka', 9, false, '{}'),
     ('Photo diary', 'Choto mama’s wedding', 'Family, food and far too many photos', 'My choto mama’s wedding: the whole family together, all dressed up.', 'Family, Wedding', '', 'happy', '', 10, false, '{}'),
     ('Photo diary', 'Chilling with random locals', 'Strangers who became friends for a day', 'Tea, talk and laughs with people I had never met before. The best conversations are often unplanned.', 'People, Stories', '', 'calm', '', 11, false, '{}'),
     ('My rituals', 'Gym', 'Six days a week', 'Every day but Friday: lift heavy things, put them back down, repeat.', 'Gym, Fitness', '', 'excited', '', 12, true, '{"days": [0, 1, 2, 3, 5, 6]}'),
     ('My rituals', 'Office life', 'Data Officer at T.K. Group', 'Every day but Friday: data, dashboards and spreadsheets that now fear me.', 'Work, Data', '', 'calm', 'Dhaka', 13, true, '{"days": [0, 1, 2, 3, 5, 6]}')
   ) AS v(category, title, subtitle, body, tags, date_label, mood, location, sort, visible, scrap)`,
  // the same day, the owner's "go" on showing the hidden cards that look whole without a photo: G3's five (passes, the camera, the postcard)
  // and G7's five diary pages; the four photo piles (Little me, NSU concerts, Turf, Bashundhara night-outs) stay hidden until their photos come
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3g7-show-more') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET visible = true
   FROM sections s
   WHERE s.id = i.section_id AND EXISTS (SELECT 1 FROM first) AND i.visible = false
     AND ((s.slug = 'adventures' AND i.title IN ('Kaptai', 'Devotakhum', 'Cox’s Bazar', 'Train surfing', 'Bhai brothers travelling back home'))
       OR (s.slug = 'life' AND i.title IN ('My childhood friend', 'College days', 'Wicked moments in NSU classes', 'Choto mama’s wedding', 'Chilling with random locals')))`,
  // the same day, the owner: the metro and the local bus are both chaotic in Bangladesh and shouldn't be boarding passes, and there were too many
  // passes (6 of 9). The Subsection picks the frame, so: places visited become postcards (Wanderings), the two Dhaka rides cameras (Daily quests),
  // the Bhai brothers' journey a polaroid (Through my eyes), and only Sajek, the trip still ahead, keeps a pass. Frames take turns along the row.
  // The metro's words said calm; they now say rush hour. A card the owner has already changed (its Subsection) is left alone.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-frames-mix') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET category = v.cat, sort = v.sort, subtitle = COALESCE(v.sub, i.subtitle), body = COALESCE(v.body, i.body), pass = COALESCE(v.pass, i.pass)
   FROM sections s, (VALUES
     ('Bucket list', 'Bucket list', 'Bucket list', 1, NULL::text, NULL::text, NULL::text),
     ('Kaptai', 'Expeditions', 'Wanderings', 2, NULL, NULL, NULL),
     ('Dhaka Local Bus', 'Dhaka rides', 'Daily quests', 3, NULL, NULL, '{"vehicle": "bus"}'),
     ('Devotakhum', 'Expeditions', 'Wanderings', 4, NULL, NULL, NULL),
     ('Train surfing', 'Quest chronicles', 'Quest chronicles', 5, NULL, NULL, NULL),
     ('Cox’s Bazar', 'Expeditions', 'Wanderings', 6, NULL, NULL, NULL),
     ('Dhaka Metro Rail', 'Dhaka rides', 'Daily quests', 7, 'Rush hour · MRT Line 6',
      'Fast, cool and above the traffic, until rush hour turns it into a packed box of elbows and backpacks. You don’t board the Dhaka Metro: the crowd carries you in.',
      '{"vehicle": "train"}'),
     ('Bhai brothers travelling back home', 'Moments', 'Through my eyes', 8, NULL, NULL, NULL),
     ('Sajek Valley', 'Expeditions', 'Expeditions', 9, NULL, NULL, NULL)
   ) AS v(title, was, cat, sort, sub, body, pass)
   WHERE s.id = i.section_id AND s.slug = 'adventures' AND EXISTS (SELECT 1 FROM first) AND i.title = v.title AND i.category = v.was`,
  // the same day, the owner: Kaptai, Devotakhum and Cox's Bazar should be boarding passes, and the next destination shouldn't be one. The three
  // go back to Expeditions (a pass); Sajek Valley becomes a page of the trip planner (Dream trips, the bucket-list note) with the plan as tick
  // lines and a jeep, the way up to Sajek. Only cards still as the last step left them are changed.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-passes-back') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET category = v.cat, pass = COALESCE(v.pass, i.pass)
   FROM sections s, (VALUES
     ('Kaptai', 'Wanderings', 'Expeditions', NULL::text),
     ('Devotakhum', 'Wanderings', 'Expeditions', NULL),
     ('Cox’s Bazar', 'Wanderings', 'Expeditions', NULL),
     ('Sajek Valley', 'Expeditions', 'Dream trips',
      '{"vehicle": "car", "ticks": [{"text": "Bus to Khagrachari", "done": false}, {"text": "Jeep ride up the hills", "done": false}, {"text": "Wake up for sunrise above the clouds", "done": false}]}')
   ) AS v(title, was, cat, pass)
   WHERE s.id = i.section_id AND s.slug = 'adventures' AND EXISTS (SELECT 1 FROM first) AND i.title = v.title AND i.category = v.was`,
  // 2026-12-25, the owner: "add another card in life its about my nsu days". A photo diary page, so it looks whole until its photo arrives, with
  // its own decoration (the campus itself) so it doesn't repeat the classes or the concerts. It goes in just before NSU concerts, and everything
  // from there on moves down one, whatever order the dashboard is in by then.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-nsu-days') ON CONFLICT DO NOTHING RETURNING key),
   sec AS (SELECT id FROM sections WHERE slug = 'life' AND layout = 'scrapbook' AND EXISTS (SELECT 1 FROM first) LIMIT 1),
   at AS (SELECT COALESCE((SELECT MIN(sort) FROM items i, sec WHERE i.section_id = sec.id AND i.title = 'NSU concerts'), 6) AS sort),
   room AS (UPDATE items i SET sort = i.sort + 1 FROM sec, at WHERE i.section_id = sec.id AND i.sort >= at.sort)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, sort, visible, scrap, talk)
   SELECT sec.id, 'Photo diary', 'post', 'My NSU days', 'The campus that became a second home',
     'North South University: the lectures, the group work, the food court between classes, and the people who turned a campus into a second home.',
     'NSU, Campus, Friends', '[]', '', '', 'happy', 'North South University, Dhaka', at.sort, true,
     '{"motif": "uni"}', '{"comments": true}'
   FROM sec, at`,
  // 2026-12-25, round 2 of the owner's photos. Their own pictures, stripped of their location data, turned the right way up and resized before
  // uploading, go on the six Life cards and on the Bhai brothers' journey, and the three that were hidden for want of a photo are switched on.
  // Little me becomes The old me, because the photos are the village years, not childhood; the night-outs page becomes a diary page. Nothing
  // written by hand is overwritten: each field changes only while it still says what the earlier step wrote, and photos only go on a card with none.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3g7-photos') ON CONFLICT DO NOTHING RETURNING key),
   put AS (UPDATE items i SET
     title = CASE WHEN i.title = v.t_o THEN v.t_n ELSE i.title END,
     subtitle = CASE WHEN i.subtitle = v.s_o THEN v.s_n ELSE i.subtitle END,
     body = CASE WHEN i.body = v.b_o THEN v.b_n ELSE i.body END,
     category = CASE WHEN i.category = v.c_o THEN v.c_n ELSE i.category END,
     tags = CASE WHEN i.tags = v.tg_o THEN v.tg_n ELSE i.tags END,
     location = CASE WHEN i.location = v.loc_o THEN v.loc_n ELSE i.location END,
     scrap = CASE WHEN v.scrap_n IS NOT NULL AND i.scrap IN ('{}', '') THEN v.scrap_n ELSE i.scrap END,
     media = CASE WHEN i.media IN ('[]', '') THEN v.media_n ELSE i.media END,
     visible = CASE WHEN i.media IN ('[]', '') THEN true ELSE i.visible END
   FROM sections s, (VALUES
     ('life', 'Little me', 'The old me', 'Childhood pictures', 'Before Dhaka',
      'Before the beard, the code and the gym: the original version.',
      'Panjabi on Eid morning, the canal behind the house, the field, and the same three or four faces in every photo. Bhatiary made me.',
      'Random snapshots', 'Random snapshots', 'Childhood', 'Village, Friends, Eid', '', 'Bhatiary, Sitakunda', '{"motif": "village"}',
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-01-3eD03qvrS8CoKLH4psBS118DYuHqLN.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-02-1o95a3CAgzjITk3GcJU97bmDXZn0BT.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-03-U2sOZpyQcZry7you3tpjAMNFDdwG6Q.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-04-f2d145cwPNUU6rzgbFlArdBFiRqLu5.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-05-wyNxafUtzCcKkJlQQasCdrn2Hov1UI.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-06-lNZBqA9j0z0CZaNq5rCaGl8MEyHDP0.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-07-c5EiIwEe4orhxvyvJOXDcF3JrTyZ2n.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-08-cZ4Dl2tpVCwRYJHyZ7CPnzmMNKv47G.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-09-zDD7J343jNXMQEGS5uvqotFXtJd27K.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-old-me-10-xAc2A1MXOmblkbmURlgn8Wr3vXdg03.jpg", "type": "image"}]'),
     ('life', 'College days', 'College days', 'And the college friends who made them', 'Cambrian College, Chattogram',
      'The best part of college was never the classes. It was these people.',
      'Black uniform, back benches, and a shirt everyone signed on the last day.',
      'Photo diary', 'Photo diary', 'College, Friends', 'College, Cambrian, Friends', '', 'Cambrian College, Chattogram', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-01-I3umNSn7bSXWaz8donGkRXHedZ8Nxo.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-02-XbLPujytVKkkBU9O5sQeqrO76ryRha.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-03-pOBYsdC0hCHc894g5q8Ox2PPReyKWh.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-04-HnShbN2F6uFyVkavulluuqEf7ijtr3.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-05-8kW0EYqLQ5rneIU1N9nf7vAQEMqYWl.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-06-rr0bdhA8EC2aPJ4MTQVJR6SHBdSYMG.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-college-days-07-TKjftGGGxDEkbiGre9lswjvojP5Ny7.jpg", "type": "image"}]'),
     ('life', 'My NSU days', 'My NSU days', 'The campus that became a second home', 'The campus that became a second home',
      'North South University: the lectures, the group work, the food court between classes, and the people who turned a campus into a second home.',
      'Boishakh and Eid in panjabi, the food court table that was always ours, football on the steps at night, and the same ten people in every photo.',
      'Photo diary', 'Photo diary', 'NSU, Campus, Friends', 'NSU, Campus, Friends', 'North South University, Dhaka', 'North South University, Dhaka', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-01-Faq8Am8In5a2KGPJPYiWvDn0y1zL3B.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-02-BmkffVPzOXsoXBGEakSh5EuHxxAo1N.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-03-X2bbqRrSpbYkhmGSqNf3YbS8xuFpEB.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-04-T18O78xYfA6zn1QgaoU8zUcnZ3P2u8.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-05-brwtWGRZMiQZU3vnzqw3uzakuNn6Je.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-06-NdvhojiQwL7MG8Ai1lfwQ5owNL2H5N.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-07-6nBQ7K5pHFXCDyKMnxllPCKTM44AJ7.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-08-l8MatlCbcIutZUpFDCWvDzOUKnb7Cl.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-09-6Za8qKLvu3kwN0QcujSFZ0RB2bJTeB.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-10-qoAXdT8NlTwUWlZwfAgF8vjeUvWtQ3.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-11-7282djBSNf0K6OXhDRZHWChLCLaYhl.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-12-8zqgg06iK8aDbsYJjsvbmd8rV6lV9U.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-13-99vzcKDTyX3EbGX07l6Wg6lCqYxcAw.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-days-14-udGVye6o9ztiO8xH9LQANXxu3qM1Ku.jpg", "type": "image"}]'),
     ('life', 'NSU concerts', 'NSU concerts', 'Loud music, louder friends', 'Loud music, louder friends',
      'Concert nights at North South University with my friends.',
      'Standing in the crowd with the stage lights in our eyes, voice gone by the end, the same faces beside me every time.',
      'Random snapshots', 'Random snapshots', 'NSU, Concerts, Friends', 'NSU, Concerts, Friends', 'North South University', 'North South University', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-01-CXMdutPQith0bjdDZAAsBVHj44MWiA.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-02-tld2FFr7453IErvVxxQBqKWthMgKTh.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-03-LUVlDK0wT0UjYAhbZ2lbH7W3cB060t.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-04-0bXXZPpggeeGYtgfdrueUs0XvgYkvx.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-05-OH4x9suzAr2ZDXYa5OPcSp8iZ1jkmd.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-06-9atISZOWYaV0CLFRnLpZXR5AzzLXA9.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-nsu-concerts-07-Cve69RFay760eJIZTcBgRHqBf7EQMC.jpg", "type": "image"}]'),
     ('life', 'Turf with Bhai brothers', 'Turf with Bhai brothers', 'Football nights', 'Football nights',
      'Football on the turf with my Bhai brothers. Nobody admits who lost.',
      'Floodlights on, fifteen of us, four different club jerseys in one team, and nobody admitting who lost.',
      'Random snapshots', 'Random snapshots', 'Football, Brothers', 'Football, Brothers', '', '', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-01-8po0tA9Bf2VLgpdEd4phMc2Btnp2uM.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-02-htNPruP0vQIEFhbbhLDWdKvxCgS6wz.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-03-3fdpp7pq90z8Y1c7UkxpHKHn86GOTw.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-04-452yXuxiLG8rmuxkn62eDr3tppyjgh.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-05-wRbHZ6CmaXm3Zlvs4z3UGUC9hQPryo.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-06-wzxIf7nYSd4hiKlhWncQjM4pcmAH4g.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-07-UhIGFMks2B9tfONjlUwWq13HoE3zpX.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-turf-08-Bet2kuFauhrtNIZp2JTIBWaaOt0fgm.jpg", "type": "image"}]'),
     ('life', 'Bashundhara night-outs', 'Bashundhara night-outs', 'Never planned, always fun', 'Never planned, always fun',
      'Random nights out around Bashundhara R/A, the kind that start with “just a quick tea”.',
      'It starts with “just a quick cha” at the tong and ends somewhere on the 300 feet at two in the morning.',
      'Random snapshots', 'Photo diary', 'Friends, Night out', 'Friends, Night out', 'Bashundhara R/A, Dhaka', 'Bashundhara R/A, Dhaka', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-01-WPzab8EUOdsnYr2tFg64jdTwN3uf61.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-02-pLey2bqT8g8hl1mAcVTGkdxPplOIIv.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-03-0ztKvYnDui3sL8DmGic4fEHsFSpRbM.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-04-wpoK1sde85hKNdC0vr1rqkM3Iswhja.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-05-D0umbAjYSqjS5RYPgp0g16l9ECYsZL.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-06-Fr8AT1PEBtNGGN32vWVCbX4XQkIzP1.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-07-aMB4Un4VQwbDXzXG34DfPgTFB9FJgM.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-night-outs-08-0OEVWg4UbOQynz2Mm5rVQpuVBAPnXx.jpg", "type": "image"}]'),
     ('adventures', 'Bhai brothers travelling back home', 'Bhai brothers travelling back home', 'A journey back home', 'A journey back home',
      'My Bhai brothers on the way back home. Some journeys are about the people, not the place.',
      'Bags at the bus counter past midnight, the whole footpath taken over, and a room full of us before everyone scattered home.',
      'Moments', 'Moments', 'Family, Brothers, Home', 'Family, Brothers, Home', '', '', NULL,
      '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-01-y6qqM4Xpjlp8ERqeSqzfKcgxoNaifP.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-02-XjEFKsg8qgHbHROS4KLfxRY8EDjUmI.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-03-A3omDACch24f0ldsl5rS4PyUb0DDx2.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-04-fwvymItFxQTsiurIQzMGTV2GYApt5I.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-05-VbsXYNN05UFUVxC6BE5V2sAUXwHh48.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-06-SbNov6zAY7kmJXh2JXepc2sVAhifSz.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-07-HpYUEpjF4YQccAwDybxJEB3EuLpmVp.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-08-5QBAwF5n5MvOX0IlVgqsyTZHSiXA7n.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-09-TSF1ByMyaMdcjynhPtVzjfIvoVOC14.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-10-RDHzox3OqkbEnBKXsnjY3VHO9HEdNo.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-11-VK7u5cF8YWwMNPCyvEssGNlnRk8KGN.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-bhai-brothers-home-12-DEaKx4r05OiMmRLmD08I5agfA9lYUM.jpg", "type": "image"}]')
   ) AS v(slug, t_o, t_n, s_o, s_n, b_o, b_n, c_o, c_n, tg_o, tg_n, loc_o, loc_n, scrap_n, media_n)
   WHERE s.id = i.section_id AND s.slug = v.slug AND EXISTS (SELECT 1 FROM first) AND i.title = v.t_o),
   gone AS (SELECT i.* FROM items i JOIN sections s ON s.id = i.section_id WHERE EXISTS (SELECT 1 FROM first) AND s.slug = 'life'
     AND i.media IN ('[]', '') AND i.title IN ('My childhood friend', 'Wicked moments in NSU classes', 'Choto mama’s wedding', 'Chilling with random locals')),
   binned AS (INSERT INTO bin (kind, label, data)
     SELECT 'entry', g.title, json_build_object(
       'items', json_build_array(row_to_json(g)),
       'comments', COALESCE((SELECT json_agg(c) FROM comments c WHERE c.item_id = g.id), '[]'::json),
       'reactions', COALESCE((SELECT json_agg(r) FROM reactions r WHERE r.item_id = g.id), '[]'::json),
       'votes', COALESCE((SELECT json_agg(v) FROM votes v WHERE v.item_id = g.id), '[]'::json))::text
     FROM gone g RETURNING id)
   DELETE FROM items WHERE id IN (SELECT id FROM gone)`,
  // 2026-12-25, the owner: the writing on the cards was "small unfunny and catchy", and should read "like a lifetime memorial timestamps". Each
  // Life card now carries a stamp of when it was, shown in the page's own corner, and a longer line written as remembering rather than labelling.
  // The two maps of where they've lived and Office life go to the Recycle bin as the cards without pictures. Only writing still as the last step
  // left it is changed, only an empty date is filled, and only a card that still has no photo of its own is taken out.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-memorial') ON CONFLICT DO NOTHING RETURNING key),
   put AS (UPDATE items i SET
     subtitle = CASE WHEN i.subtitle = v.s_o THEN v.s_n ELSE i.subtitle END,
     body = CASE WHEN i.body = v.b_o THEN v.b_n ELSE i.body END,
     date_label = CASE WHEN i.date_label = '' THEN v.d_n ELSE i.date_label END
   FROM sections s, (VALUES
     ('The old me', 'Before Dhaka', 'The boy from Bhatiary',
      'Panjabi on Eid morning, the canal behind the house, the field, and the same three or four faces in every photo. Bhatiary made me.',
      'Eid morning, four of us in panjabi, nowhere to be and all day to be there. The canal behind the house, the field after the rain, the same tin roof in every picture. Nobody told us these were the good ones.', 'Bhatiary · up to 2021'),
     ('College days', 'Cambrian College, Chattogram', 'Cambrian College, Chattogram',
      'Black uniform, back benches, and a shirt everyone signed on the last day.',
      'Black uniform, back bench, the whole batch folded into one frame. On the last day we signed each other’s shirts and stood outside the gate pretending it wasn’t over. It was.', 'Class of 2019'),
     ('My NSU days', 'The campus that became a second home', 'The campus that became a second home',
      'Boishakh and Eid in panjabi, the food court table that was always ours, football on the steps at night, and the same ten people in every photo.',
      'Boishakh and Eid in panjabi, the food court table that was somehow always ours, football on the steps once the day was done. Ten of us, one campus, and years that went far too fast.', 'North South · 2022 – now'),
     ('NSU concerts', 'Loud music, louder friends', 'Lights up, voice gone',
      'Standing in the crowd with the stage lights in our eyes, voice gone by the end, the same faces beside me every time.',
      'First song, phones up. Third song, voice gone. We came out deaf and grinning every time, and I remember the crowd better than the band.', 'Every concert night'),
     ('Turf with Bhai brothers', 'Football nights', 'Floodlights and four club jerseys',
      'Floodlights on, fifteen of us, four different club jerseys in one team, and nobody admitting who lost.',
      'Ten at night, floodlights on, fifteen of us: Argentina, Barça, United and Madrid all somehow on the same team. Everyone a striker, nobody a keeper, and to this day nobody has admitted losing.', 'Night games'),
     ('Bashundhara night-outs', 'Never planned, always fun', 'Never planned, always worth it',
      'It starts with “just a quick cha” at the tong and ends somewhere on the 300 feet at two in the morning.',
      'It always starts with “just a quick cha” at the tong. Then the empty 300 feet at two in the morning, one plate of something between six of us, and the walk back arguing about absolutely nothing.', '2 a.m. · Bashundhara'),
     ('Gym', 'Six days a week', 'Everything but Friday',
      'Every day but Friday: lift heavy things, put them back down, repeat.',
      'Every day but Friday: pick it up, put it down, come back tomorrow. The one appointment I have never once talked myself out of.', 'Six days a week')
   ) AS v(t, s_o, s_n, b_o, b_n, d_n)
   WHERE s.id = i.section_id AND s.slug = 'life' AND EXISTS (SELECT 1 FROM first) AND i.title = v.t),
   gone AS (SELECT i.* FROM items i JOIN sections s ON s.id = i.section_id WHERE EXISTS (SELECT 1 FROM first) AND s.slug = 'life'
     AND i.media IN ('[]', '') AND i.title IN ('Bhatiary, Sitakunda', 'Bashundhara R/A, Dhaka', 'Office life')),
   binned AS (INSERT INTO bin (kind, label, data)
     SELECT 'entry', g.title, json_build_object(
       'items', json_build_array(row_to_json(g)),
       'comments', COALESCE((SELECT json_agg(c) FROM comments c WHERE c.item_id = g.id), '[]'::json),
       'reactions', COALESCE((SELECT json_agg(r) FROM reactions r WHERE r.item_id = g.id), '[]'::json),
       'votes', COALESCE((SELECT json_agg(v) FROM votes v WHERE v.item_id = g.id), '[]'::json))::text
     FROM gone g RETURNING id)
   DELETE FROM items WHERE id IN (SELECT id FROM gone)`,
  // 2026-12-25, the owner's gym photos arrived: the Gym card keeps its habit tracker and its six ticked days, and its photo is taped on beside
  // them. Only a card that still has no photo of its own is given one.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-gym-photos') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET media = '[{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-01-x5EnZtdmI4Nhnd8SXZo0d2PYfxEvpL.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-02-rSnCkQstH5Xf9lm3V9ziewcDOYmUhq.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-03-1qmx0DryZT00ipENybZ4jYzp3TY4P6.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-04-RPtdAH3FZVA6asFFPNE5JiUwKgsM13.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-05-hPqVUDVZC4BB1aviuLlW8aisTtgQJK.jpg", "type": "image"},{"url": "https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/life-gym-06-ZoXtemDw7tsSCT5pk1pdNIYyq2Y6B0.jpg", "type": "image"}]'
   FROM sections s
   WHERE s.id = i.section_id AND s.slug = 'life' AND EXISTS (SELECT 1 FROM first) AND i.title = 'Gym' AND i.media IN ('[]', '')`,
  // 2026-12-26, the owner: the stories on the cards read short, "there have to be more word in a funny wicked memoriable sence". Each Life card
  // gets a longer one in that voice. A card whose story the owner has since changed is left exactly as they wrote it.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-stories') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET body = v.b_n
   FROM sections s, (VALUES
     ('The old me', 'Eid morning, four of us in panjabi, nowhere to be and all day to be there. The canal behind the house, the field after the rain, the same tin roof in every picture. Nobody told us these were the good ones.',
      'Eid morning, four of us in panjabi, hair still wet, nowhere to be and the whole day to be there. The canal behind the house was the swimming pool, the field after rain was the stadium, and the same tin roof turns up in every photo like it was charging us rent. We were in a hurry back then: Dhaka, a campus, a job, a life that started somewhere else. Nobody warned us that the good days were already running, and that one day I would be the boy explaining this village to people who have never seen it.'),
     ('College days', 'Black uniform, back bench, the whole batch folded into one frame. On the last day we signed each other’s shirts and stood outside the gate pretending it wasn’t over. It was.',
      'Black uniform, back bench, and the whole batch folded into one frame because everyone wanted in and nobody wanted the front row. We learned exactly enough to pass and everything else from each other: how to get out of a class, into a tournament, and back before anyone noticed we had gone. Attendance was a team sport. On the last day we signed each other’s shirts, swore we would meet every month, and stood outside the gate pretending it wasn’t over. It was. I would still take that bench back tomorrow.'),
     ('My NSU days', 'Boishakh and Eid in panjabi, the food court table that was somehow always ours, football on the steps once the day was done. Ten of us, one campus, and years that went far too fast.',
      'Boishakh in red and white, Eid in panjabi, and a food court table that was somehow always ours — if anyone else sat there we simply stood near it until they felt guilty. Classes happened, allegedly. What I actually remember is football on the steps once the day was done, group projects where one person worked and five supervised with great confidence, and the same ten faces in every single photo. Everyone warned me these years would be the fastest of my life. Deeply annoying people. They were right.'),
     ('NSU concerts', 'First song, phones up. Third song, voice gone. We came out deaf and grinning every time, and I remember the crowd better than the band.',
      'First song: phones up. Third song: voice gone. By the end we were a crowd of strangers who had become best friends for two hours, all shouting the same wrong lyrics with absolute confidence. We came out deaf, soaked, grinning, one bottle of water between six people, already planning the next one on the way out. Ask me who played and I have to think about it. Ask me who was standing beside me and I can name every one of them, in order.'),
     ('Turf with Bhai brothers', 'Ten at night, floodlights on, fifteen of us: Argentina, Barça, United and Madrid all somehow on the same team. Everyone a striker, nobody a keeper, and to this day nobody has admitted losing.',
      'Ten at night, floodlights on, fifteen of us, and four club jerseys — Argentina, Barça, United and Madrid all somehow on the same team. Everyone is a striker. Nobody is a keeper. Whoever arrives last goes in goal and spends the whole match explaining that he is actually a winger. No referee, so every foul becomes a long court case; no scoreboard, so the score is whatever the loudest man says it is. We play until someone’s mother calls, then stand around sweating and arguing for another half an hour. To this day nobody has admitted losing, and nobody ever will.'),
     ('Bashundhara night-outs', 'It always starts with “just a quick cha” at the tong. Then the empty 300 feet at two in the morning, one plate of something between six of us, and the walk back arguing about absolutely nothing.',
      'It always starts with “just a quick cha” at the tong, and in the history of this group nobody has ever gone home after one cha. Then it is the empty 300 feet at two in the morning, one plate of something shared between six people, and a bill discussed like a national issue. We fix the whole country on the walk back and forget every solution by morning. Someone always says he will sleep early tomorrow, while ordering another tea. Never planned, never once regretted, and somehow always the night everyone remembers.'),
     ('Gym', 'Every day but Friday: pick it up, put it down, come back tomorrow. The one appointment I have never once talked myself out of.',
      'Every day but Friday: pick it up, put it down, come back tomorrow. Same people, same mirror, same argument about whose turn it is on the bench, and one man who has been doing his last set for twenty minutes. Nobody here skips leg day out loud. Progress is slow enough that only we can see it, which is exactly why the photo after the workout exists. It is the one appointment I have never talked myself out of — the only place where doing the same thing again tomorrow counts as a plan.')
   ) AS v(t, b_o, b_n)
   WHERE s.id = i.section_id AND s.slug = 'life' AND EXISTS (SELECT 1 FROM first) AND i.title = v.t AND i.body = v.b_o`,
  // 2026-12-26, the owner sent the right links: Connect's Email and GitHub (also in the footer and on the receipt), only while they're still the starter's placeholders.
  `WITH first AS (INSERT INTO done_once (key) VALUES ('owner-links') ON CONFLICT DO NOTHING RETURNING key),
   final AS (SELECT (SELECT jsonb_agg(CASE
         WHEN lower(e ->> 'url') = 'mailto:you@example.com' THEN jsonb_set(e, '{url}', '"mailto:solemanhossain5565@gmail.com"')
         WHEN rtrim(regexp_replace(COALESCE(e ->> 'url', ''), '^(https?://)?(www\\.)?', ''), '/') = 'github.com' THEN jsonb_set(e, '{url}', '"https://github.com/mail6heatler"')
         ELSE e END ORDER BY o) FROM jsonb_array_elements(data::jsonb -> 'socials') WITH ORDINALITY AS t(e, o)) AS a
     FROM settings WHERE id = 1 AND data LIKE '{%' AND jsonb_typeof(data::jsonb -> 'socials') = 'array' AND EXISTS (SELECT 1 FROM first))
   UPDATE settings SET data = jsonb_set(data::jsonb, '{socials}', (SELECT a FROM final))::text WHERE id = 1 AND EXISTS (SELECT 1 FROM final WHERE a IS NOT NULL)`,
  // the same message: EyeHealth AI's button opened the Flappy Bird project; it gets its own repository
  `WITH first AS (INSERT INTO done_once (key) VALUES ('eyehealth-link') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET links = replace(i.links, 'https://github.com/mail6heatler/Flappy_Bird_Dark-Continetnt-.git', 'https://github.com/mail6heatler/EyeHealthAI.git')
   FROM sections s WHERE s.id = i.section_id AND s.slug = 'made' AND i.title = 'EyeHealth AI' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-26, the owner: "switch it off, only keep the hero one": the scroll-down hint after the hero ("Next: Adventures"); the hero's own
  // button is a hero piece and stays. Once only, so the switch on the Appearance page is theirs again afterwards
  `WITH first AS (INSERT INTO done_once (key) VALUES ('scrollhint-hero-only') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE settings SET data = (data::jsonb || jsonb_build_object('effects', COALESCE(data::jsonb -> 'effects', '{}'::jsonb) || '{"scrollhint": false}'::jsonb))::text
   WHERE id = 1 AND data LIKE '{%' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-29, the owner: "remove the telegram system from settings now". The bot's token, its name, the owner's chat and the last alert's time go with it
  `WITH first AS (INSERT INTO done_once (key) VALUES ('telegram-out') ON CONFLICT DO NOTHING RETURNING key)
   DELETE FROM secrets WHERE key IN ('tg_token', 'tg_bot', 'tg_chat', 'tg_last') AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-30, the owner kept all eight project cards of a preview ("keep all, build them on the real site"): each project in Made drawn as the thing it is
  // (lib/projectCard.ts), with a line of its own, real links and APEX as a new card. First the cards as they were are kept in `secrets` (never sent to a
  // browser), so the old words can be put back; the owner's stories stay as they wrote them
  `INSERT INTO secrets (key, value)
   SELECT 'g2_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'made' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  // the same order as now, with room left between two cards for a new one
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g2-cards-order') ON CONFLICT DO NOTHING RETURNING key),
   o AS (SELECT i.id, ROW_NUMBER() OVER (ORDER BY i.sort, i.id) * 10 AS n FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'made')
   UPDATE items i SET sort = o.n FROM o WHERE o.id = i.id AND EXISTS (SELECT 1 FROM first)`,
  // APEX, right after HEARTH and with its card's settings, only where HEARTH is (so a fresh database doesn't get it)
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g2-card-apex') ON CONFLICT DO NOTHING RETURNING key)
   INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, sort, style, talk, card, media, image_url)
   SELECT i.section_id, '', 'post', 'APEX', 'My own gym and meal tracker, as a real Android app.',
     'APEX keeps my weight, protein, calories, water, steps and workouts in one place, with history and streaks.

It''s a real Android app, built from one file. Everything stays on the phone, so it works with no internet, and meals are named in Bangla.

When there''s a new version, APEX offers it the next time you open it.',
     'Android, Offline, Bangla', '[{"label": "Download", "url": "https://github.com/mail6heatler/apex/releases/latest/download/Apex.apk"}, {"label": "GitHub", "url": "https://github.com/mail6heatler/apex"}]', i.sort + 5, i.style, i.talk, '{"look": "mobile", "face": "/projects/apex-icon.svg", "more": {"points": "Works offline\\nMeals named in Bangla\\nUpdates itself", "notice": "Update Apex: version 1.0.7"}}',
     '[{"url": "/projects/apex-1.jpg", "type": "image"}, {"url": "/projects/apex-2.jpg", "type": "image"}, {"url": "/projects/apex-3.jpg", "type": "image"}]', '/projects/apex-1.jpg'
   FROM items i JOIN sections s ON s.id = i.section_id
   WHERE s.slug = 'made' AND s.layout = 'windows' AND i.title = 'Project-HEARTH' AND EXISTS (SELECT 1 FROM first)
     AND NOT EXISTS (SELECT 1 FROM items x WHERE x.section_id = i.section_id AND x.title ILIKE 'apex')
   LIMIT 1`,
  // a card's sizes dragged for the old window go (they'd misplace the new pieces), its dock icon stays; ThinkBound's long name moves into its story;
  // EyeHealth's screenshot is the same one with the line of a phone number cut off
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g2-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, title, subtitle, tags, card, links, media) AS (VALUES
     ('Project-HEARTH', 'Project HEARTH', 'Fire burns as a ball in space. This turns NASA''s tests into safety answers for crews.', 'NASA data, AI agent, Space', '{"look": "cabin", "more": {"num": "847", "label": "NASA fire tests, cleaned up", "key": "Supported, Extrapolated, No data"}}', '[{"label": "Live site", "url": "https://project-hearth-five.vercel.app"}, {"label": "GitHub", "url": "https://github.com/mail6heatler/Project-HEARTH"}]', ''),
     ('EyeHealth AI', 'EyeHealth AI', '7 AI models raced to sort eye scans into 8 types. Mine won, and it shows where it looked.', 'AI, Health', '{"look": "scanner", "more": {"result": "Diabetic retinopathy", "sure": "92% sure", "scores": "75.07, 80.86, 82.18, 82.29, 83.04, 87.89, 91.68", "best": "Ours", "note": "Student research, not a medical tool"}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/EyeHealthAI"}]', '[{"url": "/projects/eye-scan.jpg", "type": "image"}, {"url": "/projects/eye-heat.jpg", "type": "image"}, {"url": "/projects/eye-app.jpg", "type": "image"}]'),
     ('Flappy Bird: Dark Continetnt', 'Flappy Bird: Dark Continent', 'My spooky take on the classic, made in Python. A pipe is half a point, a coin is two.', 'Python, Pygame, Game', '{"look": "arcade", "more": {"press": "Flap"}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/Flappy_Bird_Dark-Continetnt-"}]', ''),
     ('ThinkBound', 'ThinkBound', 'Think as long as it takes. Not a token more.', 'LLM, vLLM, Research', '{"look": "ladder", "more": {"q1": "Easy", "a1": "Good enough at 1K. Stop.", "q2": "Harder", "a2": "Good enough at 4K. Stop.", "q3": "Too hard", "a3": "Still not sure at 16K, so it says so.", "note": "Research in progress. The ladder is an illustration."}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/ThinkBound"}]', ''),
     ('solemanhossain.com', 'solemanhossain.com', 'You''re inside it right now. I built the site, its themes and the private dashboard that runs it.', 'Next.js, PostgreSQL, three.js', '{"look": "mirror", "more": {"address": "solemanhossain.vercel.app", "name": "Shourobh", "head": "Curious by Nature.", "hello": "Say hello"}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/solemanhossain.com"}]', ''),
     ('Plant Disease Classifier', 'Plant Disease Classifier', 'Show it a leaf, by photo or live camera, and it names the plant and what''s wrong with it.', 'Python, PyTorch, Tkinter', '{"look": "leafy", "more": {"result": "Blueberry leaf", "sure": "93.7% sure", "stamp": "Healthy", "note": "Neural network and desktop app, in Python"}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/Plant_Diseas_Detection_and_Quality_Classification"}]', ''),
     ('Bank Customer Service Chatbot', 'Bank Chatbot', 'It looks in the bank''s own document first, then answers.', 'Python, RAG, Llama 3.2', '{"look": "lookup", "more": {"question": "What is the account opening process?", "source": "bank.pdf", "steps": "Fill in the signature card\\nFill in the application form\\nAn officer checks it\\nPay in your first deposit\\nGet your cheque book", "note": "Runs on your own computer, with Llama 3.2"}}', '[{"label": "GitHub", "url": "https://github.com/mail6heatler/RAG_Chatbot"}]', ''))
   UPDATE items i SET title = v.title, subtitle = v.subtitle, tags = CASE WHEN i.tags = '' THEN v.tags ELSE i.tags END, links = v.links,
     body = CASE WHEN i.title = 'ThinkBound' AND i.subtitle ILIKE 'ThinkBound: %' THEN '**' || SUBSTRING(i.subtitle FROM 13) || '**' || E'\\n\\n' || i.body ELSE i.body END,
     card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text,
     media = CASE WHEN v.media = '' THEN i.media ELSE v.media END, image_url = CASE WHEN v.media = '' THEN i.image_url ELSE '/projects/eye-scan.jpg' END
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'made' AND s.layout = 'windows' AND i.type = 'post' AND i.title = v.was AND EXISTS (SELECT 1 FROM first)`,
  // the other projects' Subsection is "Project"; APEX, made by the step above, takes the one its neighbours have
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g2-apex-sub') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET category = n.category
   FROM sections s, (SELECT i2.section_id, i2.category FROM items i2 WHERE i2.title = 'Project HEARTH') n
   WHERE s.id = i.section_id AND n.section_id = i.section_id AND s.slug = 'made' AND i.title = 'APEX' AND i.category = '' AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-30, the owner: the same for Me, "no preview direct so it in site with keep option": each entry drawn as the thing it's about (lib/meCard.ts), with the
  // song's, the book's and the show's own names as titles and what the title used to say as the small label. The cards as they were are kept first
  `INSERT INTO secrets (key, value)
   SELECT 'g1_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'me' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  // the stories, pictures, order and subsections stay; sizes dragged for the old cards go, because they'd misplace the new pieces
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g1-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, title, subtitle, card, links) AS (VALUES
     ('Hi there', '', '', '{"look": "toybox", "more": {"says": "Hello, I''m Shourobh. Batteries not included.\\nError 404: serious mode not found.\\nPlease don''t return me, the shop is closed.", "stamp": "Handle with care"}}', ''),
     ('The Promise Neverland', 'The Promised Neverland', '', '{"look": "lantern", "more": {"say": "Shh. Mama is listening."}}', ''),
     ('You pull what you are', '', '', '{"look": "magnet", "more": {"q1": "Good vibes", "good": "Kindness, Luck, Calm", "a1": "Bring calm, and calm finds you.", "q2": "Bad vibes", "bad": "Drama, Stress, Excuses", "a2": "Bring drama, and drama moves in."}}', ''),
     ('On Repeat', 'I Want It That Way', 'Backstreet Boys, 1999. Been listening to it for quite some time.', '{"look": "discman", "more": {"kick": "On repeat", "name": "SHOURO-MAN"}}', '[{"label": "Listen", "url": "https://www.youtube.com/watch?v=4fndeDfaWCg"}]'),
     ('Reading this book', '1984', 'George Orwell, 1949. A world where the government controls the news, the past, even your thoughts.', '{"look": "novel", "more": {"kick": "Reading now", "by": "George Orwell", "eye": "I''m watching you.", "inside": "My takeaway: think for yourself, and keep the freedom to question."}}', ''),
     ('Watching Right Now', 'Band of Brothers', 'HBO, 2001. Ten episodes with Easy Company.', '{"look": "telly", "more": {"kick": "Watching right now"}}', ''),
     ('Love Sayeri', '', '', '{"look": "couplet", "more": {"verses": "Capturing the universe of human emotion,\\ntwo lines at a time.\\n\\nHazaaron khwahishen aisi ke har khwahish pe dam nikle\\nBahut nikle mere armaan lekin phir bhi kam nikle\\n- Mirza Ghalib\\n\\nIshq ne Ghalib nikamma kar diya\\nWarna hum bhi aadmi the kaam ke\\n- Mirza Ghalib"}}', ''),
     ('Scent is Sexy', '', '', '{"look": "perfume", "more": {"label": "Eau de Shourobh", "say": "Shourobh means fragrance in Bangla."}}', ''))
   UPDATE items i SET title = CASE WHEN v.title = '' THEN i.title ELSE v.title END, subtitle = CASE WHEN v.subtitle = '' THEN i.subtitle ELSE v.subtitle END,
     links = CASE WHEN v.links = '' OR i.links LIKE '[{%' THEN i.links ELSE v.links END,
     card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'me' AND s.layout = 'notes' AND i.type = 'post' AND i.title = v.was AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-31, the owner: the same for Influences, "with its own theme and idea": every influence an experiment to touch (lib/ideaCard.ts). The cards as they were
  // are kept first
  `INSERT INTO secrets (key, value)
   SELECT 'g4_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'influences' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  // a short line only where there was none, "Nicola" to "Nikola", and the podcast's name from the line that stuck to the small label, so that line waits for the
  // owner's own words. The stories, pictures, order and subsections stay; sizes dragged for the old cards go, because they'd misplace the new pieces
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g4-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, title, subtitle, look, card) AS (VALUES
     ('Hot Takes of the Day', '', 'They say GPT-6 Astra can read a shredded page back from one scan.', 'shred', '{"more": {"secret": "Shredding me won''t help. I can still be read."}}'),
     ('A Worthy Podcast', '', 'Neil deGrasse Tyson, from deep space all the way back to us.', 'studio', '{"more": {"kick": "The Joe Rogan Experience #1904", "says": "The first galaxies, seen by the James Webb telescope\\nWhat animals feel\\nWhy your memory lies to you\\nLooking at Earth from orbit\\nAI, genes and how tough people are"}}'),
     ('The Secret Lives of Leonardo da Vinci', '', 'A painter, an inventor, and a man who wrote his notes backwards.', 'mirrorink', '{"more": {"secret": "If you can read this, you found the mirror. Keep the secret."}}'),
     ('AI “Drinks” More Water Than You', '', 'Every question you ask needs cooling water somewhere.', 'tank', '{"more": {"says": "Write my essay.\\nWhat should I cook?\\nDraw me a cat in space.\\nIs it going to rain?\\nFix my code.\\nTell me a joke.", "a1": "That''s the tank empty. Worth it?"}}'),
     ('There Will Never Be Another Programmer Like Linus Torvalds', '', 'He gave the world Linux, then Git, for free.', 'retro', '{"more": {"name": "linus.txt", "says": "1991: writes the Linux kernel at university\\nShares it with everyone\\n2005: builds Git\\nNow: phones, servers, supercomputers"}}'),
     ('Palantir, the next giant', '', '', 'orb', '{"more": {"say": "Touch me. I see things."}}'),
     ('Nicola Tesla, the man you are', 'Nikola Tesla, the man you are', 'He wanted to send power through the air, to everyone.', 'coil', '{"more": {}}'),
     ('The Battle for Your Time', '', '', 'dots', '{"more": {"num": "5", "label": "on your phone"}}'),
     ('AI Companies Are Buying—And Destroying—Antique Books', '', 'Old books are bought, scanned once, and gone.', 'muncher', '{"more": {"says": "Got any old books?\\nTasty. What was it about?\\nThat was the last copy? Oops.\\nMore, please.\\nI remember all of it. You can''t read it now."}}'))
   UPDATE items i SET title = CASE WHEN v.title = '' THEN i.title ELSE v.title END, subtitle = CASE WHEN trim(i.subtitle) = '' THEN v.subtitle ELSE i.subtitle END,
     study = ((CASE WHEN i.study LIKE '{%' THEN i.study::jsonb ELSE '{}'::jsonb END) || jsonb_build_object('look', v.look)
       || CASE WHEN v.look = 'studio' AND i.study LIKE '%The Joe Rogan Experience #1904%' THEN '{"line": ""}'::jsonb ELSE '{}'::jsonb END)::text,
     card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'influences' AND s.layout = 'study' AND i.type = 'post' AND regexp_replace(trim(i.title), '\\s+', ' ', 'g') = v.was AND EXISTS (SELECT 1 FROM first)`,
  // 2026-12-31, the owner: Life's cards "seem same", so each goes through its pictures its own way, with the story on its back (lib/lifeCard.ts). Only the look
  // changes: words, pictures, order and ticked days stay. The cards as they were are kept first; sizes dragged for the old pages go, because they'd misplace the new pieces
  `INSERT INTO secrets (key, value)
   SELECT 'g7_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'life' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g7-drawn') ON CONFLICT DO NOTHING RETURNING key),
   v (title, look) AS (VALUES ('The old me', 'trunk'), ('College days', 'shirt'), ('My NSU days', 'lift'), ('NSU concerts', 'gig'), ('Turf with Bhai brothers', 'turf'), ('Bashundhara night-outs', 'tong'), ('Gym', 'gym'))
   UPDATE items i SET scrap = ((CASE WHEN i.scrap LIKE '{%' THEN i.scrap::jsonb ELSE '{}'::jsonb END) || jsonb_build_object('look', v.look))::text,
     card = (CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END)::text
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'life' AND s.layout = 'scrapbook' AND i.type = 'post' AND trim(i.title) = v.title AND EXISTS (SELECT 1 FROM first)`,
  // the talk's picture was a screenshot with the video player's buttons along the bottom: the same picture without them
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g4-ted-picture') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET media = replace(i.media, 'https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/screenshot-2026-12-17-232939-WcjZujPFsWGWsY4epwetSQui9BJRNK.jpg', '/influences/battle-for-your-time.jpg'),
     image_url = replace(i.image_url, 'https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/screenshot-2026-12-17-232939-WcjZujPFsWGWsY4epwetSQui9BJRNK.jpg', '/influences/battle-for-your-time.jpg')
   FROM sections s WHERE s.id = i.section_id AND s.slug = 'influences' AND EXISTS (SELECT 1 FROM first)`,
  // 2027-01-01, the owner: "go, build all 14 cards" (lib/feedCard.ts): every thought in the feed as a thing that answers, with Mini Shourobh as its hero. Only the
  // look changes, and "loses" to "losses": stories, pictures, options, votes and order stay. The cards as they were are kept first; sizes dragged for the old panels
  // go, because they'd misplace the new pieces
  `INSERT INTO secrets (key, value)
   SELECT 'g5_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'feed' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g5-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, title, look, card) AS (VALUES
     ('Marvel X Hindi Songs Edit', '', 'cutter', '{}'),
     ('AI will Rule?', '', 'wrestle', '{}'),
     ('All my victory belongs to God, all my loses are mine alone.', 'All my victory belongs to God, all my losses are mine alone.', 'rooftop', '{}'),
     ('Messi or Ronaldo?', '', 'stand', '{}'),
     ('Prompting is the new Googling', '', 'spindoor', '{"more": {"says": "laptop price bd > I have 60,000 taka and I edit videos. Which laptop, and why that one?\\nhow to sleep fast > I drink cha at 11 and wake at 7. Fix my evening, hour by hour.\\nbiriyani recipe > Biriyani for 8, one small pot, no beef. What do I start first?\\nexcel remove duplicates > Two sheets, names spelled differently. How do I match them without losing anyone?"}}'),
     ('Always being reachable', '', 'buzzer', '{}'),
     ('A week with no internet, or a day with no power?', '', 'blackout', '{}'),
     ('One app survives, the rest get deleted. Which one?', '', 'lastapp', '{"more": {"good": "Camera"}}'),
     ('একলা চলো রে', '', 'nightroad', '{}'),
     ('Channa Mereya, again', '', 'cassette', '{}'),
     ('Dhaka in December', '', 'foggy', '{}'),
     ('Discipline beats motivation', '', 'rollcall', '{}'),
     ('This week, in pieces', '', 'paperbin', '{}'),
     ('deadline chai 2am deploy undo repeat', '', 'pinball', '{}'))
   UPDATE items i SET title = CASE WHEN v.title = '' THEN i.title ELSE v.title END,
     comic = ((CASE WHEN i.comic LIKE '{%' THEN i.comic::jsonb ELSE '{}'::jsonb END) || jsonb_build_object('look', v.look))::text,
     card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'feed' AND s.layout = 'comic' AND regexp_replace(trim(i.title), '\\s+', ' ', 'g') = v.was AND EXISTS (SELECT 1 FROM first)`,
  // 2027-01-01, the owner: "build all of them existing and new 6 ... keep a restore point if i want old exisiting back" (lib/growthCard.ts): every achievement as the thing
  // it is, but one that answers. Only the look and the card's own words change: titles, stories, details, pictures, dates and order stay, and nothing here is made up (the bib's
  // number and the LeetCode count are on the pictures). The cards as they were are kept first; sizes dragged for the old cards go, because they'd misplace the new pieces
  `INSERT INTO secrets (key, value)
   SELECT 'g6_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'growth' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g6-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, look, card) AS (VALUES
     ('Hybrid 3D-CNN and Vision Transformer Framework for Multi-Class Retinal Disease Classification', 'journal', '{"more": {"steps": "Eye scans\\n3D-CNN\\nVision Transformer\\nWhich disease"}}'),
     ('IEEE BECITHCON 2025', 'framed', '{}'),
     ('2nd Runner-Up at NASA Space Apps Dhaka 2026', 'pressrun', '{"more": {"caps": "\\nThe whole team\\nThe plaque\\nThe award ceremony"}}'),
     ('NASA Space Apps Dhaka 2026: Certificate of Achievement', 'polaris', '{}'),
     ('Data Officer at T.K. Group', 'tapin', '{}'),
     ('CSE Student at North South University', 'brainscan', '{"more": {"scores": "Python 70\\nJava/C 20\\nWhy won’t this model converge?! 10"}}'),
     ('A Systematic Computational Analysis of Historical Text Sources Using Modern Digital Processing Tools', 'matcher', '{}'),
     ('Inspiring Bangladesh Half Marathon 2026', 'racebib', '{"more": {"num": "7090", "label": "21.1 km", "caps": "\\nThe medal\\nA selfie with the medal"}}'),
     ('LeetCode Century: 100 Problems Solved', 'hundred', '{"more": {"num": "391"}}'),
     ('Research Assistant', 'oldbadge', '{}'))
   UPDATE items i SET award = ((CASE WHEN i.award LIKE '{%' THEN i.award::jsonb ELSE '{}'::jsonb END) || jsonb_build_object('look', v.look))::text,
     card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'growth' AND s.layout = 'awards' AND regexp_replace(trim(i.title), '\\s+', ' ', 'g') = v.was AND EXISTS (SELECT 1 FROM first)`,
  // 2027-01-01, the owner: "the pictures are ready in adventure folder make cards with them ... dont hide faces ... i have permission / go" (lib/travelCard.ts): every trip as a
  // thing that answers when pressed, with the owner's own photos and two films. Titles, lines, places, ticks and vehicles stay; a story changes only if it still says what it did,
  // pictures are added only where there were none, and Kaptai gets the month its photos were taken. The cards as they were are kept first
  `INSERT INTO secrets (key, value)
   SELECT 'g3_cards_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'adventures' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-trip-cards') ON CONFLICT DO NOTHING RETURNING key),
   v (was, card, media, old, body) AS (VALUES
     ('Kaptai', '{"look": "campfire", "more": {"caps": "The fire that did all the work\\nOne guitar, many chairs, free mist\\nOur hotel. Very small rooms.\\n6:34 a.m. Nobody asked for this.\\nA whole tray of tea\\nAshes on the ground, tea on the table"}}', '[{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-01-e1v9Gt8oNzsugf3Rj3ugbXSp6qm44e.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-02-RcgX3X0w07ca65VVSnf7X6V8eQC6xt.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-03-PmGTsXllZSoSdr9MmGsbkCGCFdhVCF.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-04-emVhFJjdoEEIzGE5p2RnipzCyApkHF.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-05-rsHmUet0kI1NUf70XzWySrw3oUQF7C.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-kaptai-06-vHwI3HfL5WhfHd5jiWH4MLBumPm7RI.jpg","type":"image"}]', 'Blue water folded between green hills: Kaptai Lake, the biggest man-made lake in Bangladesh. Been there, and the photos prove it.', 'Kaptai Lake is the biggest man-made lake in Bangladesh, folded into the green hills of Rangamati. We went in January and slept right beside it, in a row of very small tents. We called it camping. Our backs called it something else.\n\nThe night had everything it needed: one fire, one guitar and more chairs than songs we knew. The mist came in off the water and the fire did the talking.\n\nAt 6:34 in the morning we were up again for a group selfie, looking exactly like 6:34 in the morning. Then a whole tray of tea arrived, and life made sense.'),
     ('Devotakhum', '{"look": "raft", "more": {"caps": "Bamboo, bamboo and more bamboo\\nOrange jacket, bamboo pole, full confidence\\nSelfie with water that looks edited\\nThis is what the view does to people\\nSix of us, one road, no hurry"}}', '[{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-devotakhum-01-B1oaKqqjoBuiz6XDyFtaQhWmTgzmgC.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-devotakhum-02-AJwoizKU5n7pPR16pp3EnZkiel0mm9.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-devotakhum-03-LRn1bjfGaqwK9Y1x35R03Yd7GxCXEp.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-devotakhum-04-qWEMHhibxs4n83pCg6acinH93eUfqF.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-devotakhum-05-KMDMjkymHceqQYrbarI356ork7JoLf.jpg","type":"image"}]', 'A narrow emerald pool between tall rock walls, deep in the Bandarban hills. One of the most beautiful places in Bangladesh, and I went.', 'Deep in the Bandarban hills there’s a narrow emerald pool between tall rock walls, and you go in on the water. They give you an orange life jacket, some bamboo tied together, and one more piece of bamboo. That last one is the steering.\n\nThe water is so green that the photos look edited. Blame the water.\n\nThere’s a wooden boat too, and a valley that makes people open their arms like a film poster. At the end there were six of us by the road, standing like a band about to release its first album. One of the most beautiful places in Bangladesh, and I went.'),
     ('Cox’s Bazar', '{"look": "sandwave", "more": {"caps": "Twenty of us against the Bay of Bengal\\nThe sea won"}}', '[{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-coxs-bazar-01-TB2lAdpKX9SvcBIbyyrSHQ0N7hKklb.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-coxs-bazar-02-bIdXWAymsCwcYU9co3k5xSreCuRoBu.jpg","type":"image"}]', 'Over 120 km of unbroken sand along the Bay of Bengal: the longest natural sea beach in the world.', 'Over 120 km of unbroken sand along the Bay of Bengal: the longest natural sea beach in the world. I’ve walked on it, and I can report that it does not end.\n\nAbout twenty of us went into the waves in our normal clothes, because planning is for other people. Everyone got soaked. Everyone shouted. There are two photos, and nobody looks dry in either of them.\n\nThe beach has one rule: write anything you like in the sand, and the sea reads it once and deletes it. Try it. Your name lasts about one wave.'),
     ('Dhaka Local Bus', '{"look": "busdoor"}', '[{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-dhaka-local-bus-zy3IcybnYVheJjOcvd4qSCC970zFRn.mp4","type":"video","thumb":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-dhaka-local-bus-still-i1XxgoIB8BarGtjBBAX3xkEP6i5lFY.jpg"}]', 'No timetable, no fixed stops, a helper hanging off the door shouting the route, and somehow everyone gets there. Every ride on a Dhaka local bus is an adventure.', 'No timetable, no fixed stops. Just a helper hanging off the door, shouting the route like a rap battle, and somehow everyone gets there.\n\nThe seats are for people with patience. I take the doorway: one hand on the rail, sunglasses on, backpack doing its own thing, and all of Dhaka going past like a film nobody edited.\n\nThis film is eight seconds long. Wires, a flyover, buildings, wind. No ticket number, no seat number, the best view in the city. Every ride on a Dhaka local bus is an adventure, and this is the part they don’t put on the map.'),
     ('Train surfing', '{"look": "trainroof", "more": {"caps": "Sunglasses. At night. On a train.\\nTwelve seconds of wind\\nStill up here\\nPeace sign, borrowed hand"}}', '[{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-train-surfing-01-QmDj1Y18NaTH4LTshPL3aRVRoeoymW.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-train-surfing-uSm4rGn0g9irSJVOVRNvBAxvU2mGnx.mp4","type":"video","thumb":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-train-surfing-still-czmKy2cPUXWlwd6l29L7qEs2wmHScJ.jpg"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-train-surfing-02-T1fftHnH81wPyAhu0wORFprJg9Qo0L.jpg","type":"image"},{"url":"https://mufbkwlnn0ekodet.public.blob.vercel-storage.com/media/trip-train-surfing-03-pqCzVtMiLWZvSg1OntUK4MT8aIhA9R.jpg","type":"image"}]', 'The wind, the open sky and the tracks rushing by below. Did it, and I’ll remember it forever. (Please don’t try this at home.)', 'A train has seats. We were on the roof, at night, sitting there as if that was a normal place to sit.\n\nThe wind does all the talking. Street lights go by, an elevated road slides past, and the tracks rush along somewhere below you. I had my sunglasses on, at night, because if you’re going to do something silly you should at least look good doing it.\n\nDid it, and I’ll remember it forever. Please don’t try this at home. Or at a station.'),
     ('Bhai brothers travelling back home', '{"look": "bagpath", "more": {"label": "Bus counter", "caps": "Past midnight, shops shut, bags out\\nThe footpath is ours now\\nWaiting, level one\\nGroup photo, take one\\nBack on the footpath\\nWaiting, level two\\nWaiting, level three\\nTake two\\nTake three\\nTake four\\nTake five. Good enough.\\nWhoever held the camera was tired"}}', '', 'Bags at the bus counter past midnight, the whole footpath taken over, and a room full of us before everyone scattered home.', 'It was past midnight and the whole footpath was ours. Bags everywhere: suitcases, backpacks, bags on top of other bags. The shops were shut, the bus was somewhere, and we stood around on the road like luggage ourselves.\n\nThere was also a room full of us and one simple plan: a nice group photo. We took it five times. I still can’t tell you which one is the good one, so here are all of them.\n\nThen everyone scattered home. The bus takes the bags and the people. The jokes stay on the footpath.'),
     ('Bucket list', '{"look": "clawgame"}', '', 'Dreams first, tickets later. One tick at a time.', 'Ten things I want to try before I die, in no particular order, because my bank account decides the order.\n\nSome of them need courage, like jumping off something on purpose. Some need training: a full 42 km marathon, when my races so far stop at 7.5. Some need luck, like watching Messi play live. And one needs a rocket.\n\nSo I let the machine choose. Sometimes the claw slips and drops the dream, which is also how life works. You put in another coin. Dreams first, tickets later. One tick at a time.'),
     ('Sajek Valley', '{"look": "jeepclimb"}', '', 'High in the Rangamati hills, where the clouds roll in below you at sunrise. Next on the list.', 'High in the Rangamati hills there’s a valley where the clouds roll in below you at sunrise. You stand there with your tea and look down on the weather. That’s the plan, anyway.\n\nThe plan has three steps. The bus to Khagrachari: easy, I sit. The jeep up the hills: exciting, I hold on. Waking up before the sunrise: this is where the plan gets weak.\n\nI haven’t been yet. It’s next on the list, and the jeep on this card has already gone up more times than I have.'),
     ('Dhaka Metro Rail', '{"look": "rushdoors"}', '', 'Fast, cool and above the traffic, until rush hour turns it into a packed box of elbows and backpacks. You don’t board the Dhaka Metro: the crowd carries you in.', 'Most of the day the Dhaka Metro is fast, cool and above the traffic. You float over the jam below and feel like you live in the future.\n\nThen comes rush hour. The doors open, there is no space, and everyone gets in anyway. You don’t board: the crowd carries you in, turns you around and leaves you face to face with somebody’s backpack. The backpack has the best spot on the train.\n\nThe doors try to close. They touch an elbow, think about it and open again. A packed box of elbows and backpacks, and right on time.'))
   UPDATE items i SET card = ((CASE WHEN i.card LIKE '{%' THEN i.card::jsonb - 'parts' ELSE '{}'::jsonb END) || v.card::jsonb)::text,
     media = CASE WHEN v.media <> '' AND COALESCE(i.media, '') IN ('', '[]') THEN v.media ELSE i.media END,
     body = CASE WHEN i.body = v.old THEN v.body ELSE i.body END,
     date_label = CASE WHEN v.was = 'Kaptai' AND COALESCE(i.date_label, '') = '' THEN 'January 2021' ELSE i.date_label END
   FROM sections s, v
   WHERE s.id = i.section_id AND s.slug = 'adventures' AND s.layout = 'tickets' AND regexp_replace(trim(i.title), '\\s+', ' ', 'g') = v.was AND EXISTS (SELECT 1 FROM first)`,
  // the bucket list's new design (2027-01-02, the owner didn't like the claw machine: "go, build the space to sea floor one"): only if it's still the claw machine. Its dreams and ticks stay;
  // the story's last part, which was about the machine, changes only if it still says that. The card as it was is kept first
  `INSERT INTO secrets (key, value)
   SELECT 'g3_bucket_before', json_agg(row_to_json(i))::text FROM items i JOIN sections s ON s.id = i.section_id WHERE s.slug = 'adventures' AND lower(trim(i.title)) = 'bucket list' HAVING COUNT(*) > 0
   ON CONFLICT (key) DO NOTHING`,
  `WITH first AS (INSERT INTO done_once (key) VALUES ('g3-bucket-fall') ON CONFLICT DO NOTHING RETURNING key)
   UPDATE items i SET card = (i.card::jsonb - 'parts' - 'more' || '{"look": "freefall"}'::jsonb)::text,
     body = replace(i.body, 'So I let the machine choose. Sometimes the claw slips and drops the dream, which is also how life works. You put in another coin. Dreams first, tickets later. One tick at a time.', 'So on this card I hung them where they belong, from space down to the bottom of the sea, and jumped. It’s the cheapest way to see all ten in one afternoon. Dreams first, tickets later. One tick at a time.')
   FROM sections s
   WHERE s.id = i.section_id AND s.slug = 'adventures' AND s.layout = 'tickets' AND lower(trim(i.title)) = 'bucket list' AND (CASE WHEN i.card LIKE '{%' THEN i.card::jsonb->>'look' END) = 'clawgame' AND EXISTS (SELECT 1 FROM first)`,
];

type SeedItem = {
  title: string; category?: string; type?: "post" | "poll"; subtitle?: string; body?: string;
  tags?: string; date_label?: string; status?: string; mood?: string; location?: string;
  links?: { label: string; url: string }[]; poll?: string[]; pinned?: boolean;
};
type SeedSection = {
  slug: string; code: string; nav_label: string; nav_emoji: string; eyebrow: string; eyebrow_emoji: string;
  title: string; subtitle: string; layout: string; emojis: string; categories: string; empty_text: string;
  items: SeedItem[];
};

const SECTIONS: SeedSection[] = [
  {
    slug: "me", code: "G1", nav_label: "Me", nav_emoji: "🙋‍♂️", eyebrow: "Hello, it's me", eyebrow_emoji: "🙋‍♂️",
    title: "Who's behind the chronicle",
    subtitle: "A short bio, the facts worth knowing, and the things I care about.",
    layout: "notes", emojis: "👋 🧬 💫",
    categories: "The unfiltered manual, Beliefs I'd die on, Currently obsessed with, Random facts that define me",
    empty_text: "Bio not added yet. This section fills in the moment it's written in the dashboard.",
    items: [
      { title: "The unfiltered manual", category: "The unfiltered manual",
        body: "I love exploring and trying new things, building projects, and figuring out how stuff works. " +
          "I enjoy my own company, a quiet room and a problem to chew on, but I care deeply about the people I love.\n\n" +
          "_Rewrite this from the dashboard in your own words._" },
      { title: "Currently obsessed with", category: "Currently obsessed with",
        body: "- Building this website\n- AI tinkering\n- A book I can't put down" },
    ],
  },
  {
    slug: "made", code: "G2", nav_label: "Made", nav_emoji: "⚡", eyebrow: "Things I made", eyebrow_emoji: "⚡",
    title: "Projects, builds, experiments",
    subtitle: "Each one with a title, a short note, and a link.",
    layout: "windows", emojis: "🛠️ 🔧 💻",
    categories: "Data storytelling, Code & problem solving, Brain dumps, Side quests",
    empty_text: "No projects yet. Add your first build from the dashboard.",
    items: [
      { title: "EyeHealth AI", category: "Code & problem solving", subtitle: "Featured project", status: "Featured",
        tags: "ai, health", pinned: true, body: "Describe what it does, why you built it, and what you learned.",
        links: [{ label: "View project", url: "https://github.com/" }] },
      { title: "Life Chronicle", category: "Side quests", subtitle: "This website", status: "In progress",
        tags: "nextjs, postgres", body: "The site you're looking at, with its own admin dashboard." },
    ],
  },
  {
    slug: "adventures", code: "G3", nav_label: "Adventures", nav_emoji: "✈️", eyebrow: "Adventures", eyebrow_emoji: "✈️",
    title: "Places I've been",
    subtitle: "A trail of trips: photo, place name and date.",
    layout: "tickets", emojis: "🗺️ 🧭 🌏",
    categories: "Expeditions, Quest chronicles, Through my eyes, Bucket list, Moments that made me wander",
    empty_text: "No trips logged yet.",
    items: [
      { title: "Cox's Bazar", category: "Expeditions", location: "Cox's Bazar, Bangladesh", date_label: "2025", mood: "calm",
        body: "The longest beach I've ever walked. Write the story here." },
      { title: "Somewhere next", category: "Bucket list", location: "To be decided", mood: "excited",
        body: "A place I want to go." },
    ],
  },
  {
    slug: "influences", code: "G4", nav_label: "Influences", nav_emoji: "🧠", eyebrow: "Influences", eyebrow_emoji: "🧠",
    title: "What shaped the way I think",
    subtitle: "Books, songs, people, ideas: short notes on what stuck with me and why.",
    layout: "study", emojis: "📚 🎯 🧠",
    categories: "Books that broke me open, Songs that get it, People who made me think, The internet thinks I should know",
    empty_text: "No influences logged yet. Add a few from the dashboard to fill this shelf.",
    items: [],
  },
  {
    slug: "feed", code: "G5", nav_label: "Feed", nav_emoji: "🔥", eyebrow: "Brain chaos feed", eyebrow_emoji: "🔥",
    title: "Unfiltered, as it happens",
    subtitle: "Short thoughts, hot takes and polls. Newest at the top.",
    layout: "comic", emojis: "💭 🔥 💬",
    categories: "Poems I'm obsessed with, On repeat, Hot takes, This week's brain dump, Sayings that stuck, Creative chaos, Currently vibing with, Quick fire questions, Overrated or underrated, Would you rather",
    empty_text: "Nothing posted yet.",
    items: [
      { title: "Overrated or underrated: dark mode?", category: "Overrated or underrated", type: "poll",
        poll: ["Overrated", "Underrated", "Perfectly rated"] },
      { title: "Recursion is just trusting your future self", category: "Hot takes", date_label: "Today", mood: "excited",
        body: "And honestly that's the scariest part of programming." },
    ],
  },
  {
    slug: "growth", code: "G6", nav_label: "Growth", nav_emoji: "📈", eyebrow: "Achievements", eyebrow_emoji: "📈",
    title: "Milestones along the way",
    subtitle: "A running timeline of wins, certificates, lessons, and the hard seasons too.",
    layout: "awards", emojis: "🏆 📈 🎖️",
    categories: "Career milestones, Skills & certifications, Wins & lessons, Hall of fame",
    empty_text: "No milestones yet.",
    items: [
      { title: "Data Officer at T.K. Group", category: "Career milestones", date_label: "Now", mood: "happy" },
      { title: "A hard season", category: "Wins & lessons", date_label: "Some time ago", mood: "sad",
        body: "Not every chapter is a happy one. This is a place to write about those honestly too." },
    ],
  },
  {
    slug: "life", code: "G7", nav_label: "Life", nav_emoji: "📸", eyebrow: "Unfiltered life", eyebrow_emoji: "🌟",
    title: "Life outside the work",
    subtitle: "A photo grid, updated whenever something's worth keeping.",
    layout: "scrapbook", emojis: "📸 🌟 🎨",
    categories: "Photo diary, Where I've lived, My rituals, Random snapshots",
    empty_text: "No photos yet. Upload your first one from the dashboard.",
    items: [],
  },
  {
    slug: "connect", code: "G8", nav_label: "Connect", nav_emoji: "💬", eyebrow: "Let's connect", eyebrow_emoji: "💬",
    title: "Find me elsewhere",
    subtitle: "Say hello, leave a note on the wall, or find me on the links below.",
    layout: "chat", emojis: "🤝 ✉️ 🌐",
    categories: "Testimonials",
    empty_text: "",
    items: [],
  },
];

export async function seed(q: Q) {
  const inserted = await q(
    `INSERT INTO settings (id, data) VALUES (1, $1) ON CONFLICT (id) DO NOTHING RETURNING id`,
    [JSON.stringify(DEFAULT_SETTINGS)]
  );
  if (inserted.length === 0) return; // already seeded

  for (const [si, s] of SECTIONS.entries()) {
    const [sec] = await q(
      `INSERT INTO sections (slug, code, nav_label, nav_emoji, eyebrow, eyebrow_emoji, title, subtitle, layout, emojis, categories, empty_text, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [s.slug, s.code, s.nav_label, s.nav_emoji, s.eyebrow, s.eyebrow_emoji, s.title, s.subtitle, s.layout,
       s.emojis, s.categories, s.empty_text, si + 1]
    );
    if (!sec) continue;
    for (const [ii, it] of s.items.entries()) {
      await q(
        `INSERT INTO items (section_id, category, type, title, subtitle, body, tags, links, date_label, status, mood, location, poll_options, pinned, sort)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [sec.id, it.category ?? "", it.type ?? "post", it.title, it.subtitle ?? "", it.body ?? "", it.tags ?? "",
         JSON.stringify(it.links ?? []), it.date_label ?? "", it.status ?? "", it.mood ?? "", it.location ?? "",
         JSON.stringify(it.poll ?? []), it.pinned ?? false, ii + 1]
      );
    }
  }
}
