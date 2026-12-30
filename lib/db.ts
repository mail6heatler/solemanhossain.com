/**
 * Database layer.
 *
 * - In production (Vercel), set DATABASE_URL to a Postgres database (Neon, Supabase, etc.).
 * - Locally, if DATABASE_URL is not set, an embedded Postgres (PGlite) stores data in ./.data
 *   so `npm run dev` works with zero setup.
 *
 * Tables are created automatically on first use and filled with starter content once.
 */
import { createHash } from "crypto";
import { SCHEMA, seed } from "./schema";

export type Row = Record<string, any>;
type Client = { query: (text: string, params?: unknown[]) => Promise<Row[]> };

const g = globalThis as unknown as { __dbReady?: Promise<Client> };

/** Preview deployments use their own database (if one is connected), so testing never touches live data. */
function databaseUrl() {
  if (process.env.VERCEL_ENV === "preview") return process.env.PREVIEW_DATABASE_URL || undefined;
  return process.env.DATABASE_URL;
}

async function createClient(): Promise<Client> {
  const url = databaseUrl();
  if (url) {
    const postgres = (await import("postgres")).default;
    const sql = postgres(url, { max: 5, idle_timeout: 20, prepare: false });
    return {
      query: async (text, params = []) =>
        (await sql.unsafe(text, params as any[])) as unknown as Row[],
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR || "./.data/pglite";
  (await import("fs")).mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  return { query: async (text, params = []) => (await db.query(text, params)).rows as Row[] };
}

/**
 * What SCHEMA says, as one short mark, kept in `secrets` (`schema_sig`) once all of it has run (2026-12-30). SCHEMA is well over a hundred statements,
 * and every server that woke up used to run them all, one after another, before its first answer. Now it asks one question, and runs them only when
 * they differ from what this database has had, so a changed list still runs by itself on the first request after a deploy.
 */
const SIG = createHash("sha256").update(SCHEMA.join("\n;\n")).digest("hex").slice(0, 40);
/** a new database has neither table yet, and one without its settings row still needs the starter content: both mean "run it all" */
const upToDate = async (db: Client) => {
  try { return (await db.query("SELECT s.value FROM secrets s, settings t WHERE s.key='schema_sig' AND t.id=1"))[0]?.value === SIG; } catch { return false; }
};

// One shared connection + one schema setup per server process, even with concurrent requests.
function ready(): Promise<Client> {
  if (!g.__dbReady) {
    g.__dbReady = (async () => {
      const db = await createClient();
      if (await upToDate(db)) return db;
      for (const stmt of SCHEMA) await db.query(stmt);
      await seed(db.query);
      await db.query("INSERT INTO secrets (key, value) VALUES ('schema_sig', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [SIG]); // last, so a run that broke off starts over
      return db;
    })().catch((e) => {
      g.__dbReady = undefined;
      throw e;
    });
  }
  return g.__dbReady;
}

/** the connection opened and the tables checked, without asking anything */
export const wakeDb = () => ready().then(() => {}, () => {});

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const db = await ready();
  return (await db.query(text, params)) as T[];
}

export async function queryOne<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
