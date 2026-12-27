import { countUnread, getCommentTotals, getRecentComments, getSections, getSettings, getRecentReactions, getReactionTotals, getReactionTotalsByEmoji, type ReactionEvent } from "@/lib/data";
import { listChats, recentVisitorMessages } from "@/lib/chat";
import ChatInbox from "@/components/admin/ChatInbox";
import Av from "@/components/site/Av";
import { isConnectLayout } from "@/lib/settings";
import { messageAction } from "@/app/actions";
import CommentTools from "@/components/admin/CommentTools";
import { requireAdmin } from "@/lib/auth";
import { REACTION_EMOJIS } from "@/lib/settings";

type P = { searchParams: Promise<{ f?: string; c?: string }> };

const fmt = (iso: string, timeZone: string) => {
  try { return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone }); }
  catch { return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }); }
};

/**
 * The Inbox: All (everything people sent, newest first), Chats (ChatInbox, like Messenger), Comments and Reactions, and one Mark all read.
 * The old Unread and On the wall tabs are filters inside Chats; their old links open All.
 */
export default async function Inbox({ searchParams }: P) {
  await requireAdmin(); // pages render in parallel with the layout, so each page must check too
  const { f, c } = await searchParams;
  const filter = f === "chats" || f === "reactions" || f === "comments" ? f : "all";
  const [chats, settings, totals, talks, unreadMsgs, sections] = await Promise.all([filter === "chats" ? listChats() : Promise.resolve([]), getSettings(), getReactionTotals(), getCommentTotals(), countUnread(), getSections()]);
  const connect = sections.find((x) => isConnectLayout(x.layout));
  const anyNew = unreadMsgs + totals.fresh + talks.fresh;
  // every form here says which tab it was on, so the page comes back to it
  const tab = <input type="hidden" name="f" value={filter} />;
  const tz = settings.timezone || "UTC";
  const n = (k: number) => (k ? ` · ${k} new` : "");
  const tabs: [string, string, string][] = [["all", "inbox", `All${n(anyNew)}`], ["chats", "messages", `Chats${n(unreadMsgs)}`], ["comments", "message-circle", `Comments${n(talks.fresh)}`], ["reactions", "heart", `Reactions${n(totals.fresh)}`]];

  return (
    <div className="adm-page">
      <h1 className="adm-h">Inbox</h1>
      <p className="adm-sub">Chats with the people who write to you, and the comments and reactions people leave on your entries.</p>
      <div className="btns" style={{ marginBottom: 16 }}>
        {tabs.map(([k, icon, l]) => (
          <a key={k} href={k === "all" ? "/admin/inbox" : `/admin/inbox?f=${k}`} className={filter === k ? "b-dark b-sm" : "b-out b-sm"}><i className={`ti ti-${icon}`} />{l}</a>
        ))}
        <form action={messageAction} style={{ marginLeft: "auto" }}><input type="hidden" name="op" value="allread" /><input type="hidden" name="id" value="0" />{tab}
          <button className="b-out b-sm" disabled={!anyNew} title={anyNew ? "Marks every chat message, comment and reaction as read" : "Nothing new to mark"}><i className="ti ti-checks" />Mark all read</button></form>
      </div>
      {filter === "all" && <AllList tz={tz} />}
      {filter === "reactions" && <ReactionList tz={tz} total={totals.total} fresh={totals.fresh} />}
      {filter === "comments" && <CommentList tz={tz} />}
      {filter === "chats" && (
        <ChatInbox initial={chats} startOpen={c && chats.some((x) => x.key === c) ? c : chats[0]?.key ?? ""} owner={settings.connect.name || settings.nickname || settings.fullName}
          avatar={settings.connect.face || settings.avatarUrl} saved={settings.connect.saved} reactOn={settings.connect.react} editorHref={connect ? `/admin/s/${connect.id}` : "/admin"} />
      )}
    </div>
  );
}

/** the visitor's avatar with what they did in its corner, or only that for someone without a pass (the Terms box) */
const Did = ({ av, cls, children }: { av: string; cls: string; children: React.ReactNode }) => av
  ? <span className="who-av"><Av av={av} /><span aria-hidden>{children}</span></span> : <span className={cls} style={{ fontSize: 17 }} aria-hidden>{children}</span>;

/** Everything people sent lately in one list, newest first: chat messages, comments and reactions, each leading to where it's handled. */
async function AllList({ tz }: { tz: string }) {
  const [msgs, comments, reactions] = await Promise.all([recentVisitorMessages(120), getRecentComments(120), getRecentReactions(120)]);
  type Row = { k: string; at: string; icon: string; av: string; who: string; kind: string; text: string; href: string; fresh: boolean };
  const rows: Row[] = [
    ...msgs.map((m) => ({ k: `m${m.id}`, at: m.at, icon: "💬", av: m.av, who: m.name, kind: "Chat", text: m.body, href: `/admin/inbox?f=chats&c=${m.key}`, fresh: !m.read })),
    ...comments.map((x) => ({ k: `c${x.id}`, at: x.created_at, icon: "🗨️", av: x.av, who: x.name, kind: `Comment on ${x.title}`, text: x.body, href: `/admin/items/${x.item_id}#comments`, fresh: !x.seen })),
    ...reactions.map((r, i) => ({ k: `r${r.item_id}-${r.emoji}-${i}`, at: r.created_at, icon: r.emoji, av: r.av, who: r.visitor, kind: `Reacted to ${r.title}`, text: "", href: `/admin/items/${r.item_id}`, fresh: !r.seen })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 150);
  if (!rows.length) return <div className="c" style={{ fontSize: 13, color: "var(--text-muted)" }}>Nothing yet. Chat messages, comments and reactions all show up here, newest first.</div>;
  return (
    <div className="ib-all">
      {rows.map((r) => (
        <a key={r.k} href={r.href} className={`ib-row${r.fresh ? " un" : ""}`}>
          <Did av={r.av} cls="ib-ic">{r.icon}</Did>
          <span style={{ minWidth: 0 }}><b>{r.who}</b><span className="ib-k">{r.kind}</span>{r.fresh && <span className="tagx red" style={{ marginLeft: 6 }}>new</span>}{r.text && <p>{r.text}</p>}</span>
          <small>{fmt(r.at, tz)}</small>
        </a>
      ))}
    </div>
  );
}

async function CommentList({ tz }: { tz: string }) {
  const list = await getRecentComments(200);
  if (list.length === 0) return <div className="c" style={{ fontSize: 13, color: "var(--text-muted)" }}>No comments yet. They show up here the moment someone posts one. An entry takes comments once you turn on Let people comment on its page.</div>;
  return (
    <>
      {list.map((c) => (
        <div key={c.id} className={`c msg ${c.seen ? "" : "unread"}${c.hidden ? " off" : ""}`}>
          <Did av={c.av} cls="chipi"><i className="ti ti-message-circle" /></Did>
          <div className="grow" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className="who">{c.name}</span>
              <span className="when">commented on</span>
              <a href={`/admin/items/${c.item_id}#comments`} className="who" style={{ textDecoration: "underline" }}>{c.title}</a>
              <span className="when">· {c.section_title} · {fmt(c.created_at, tz)}</span>
              {!c.seen && <span className="tagx red">new</span>}
              {c.hidden && <span className="tagx amber">hidden from visitors</span>}
              {c.pinned && <span className="tagx">pinned</span>}
            </div>
            <p>{c.body}</p>
            {c.reply && <p style={{ margin: "6px 0 0", paddingLeft: 10, borderLeft: "3px solid var(--mint)", color: "var(--text-soft)", fontSize: 13 }}><b>Your reply:</b> {c.reply}</p>}
            <div className="btns" style={{ marginTop: 8 }}>
              <CommentTools c={{ id: c.id, name: c.name, body: c.body, reply: c.reply, pinned: c.pinned, hidden: c.hidden }} />
              <a href={`/s/${c.section_slug}/${c.item_id}`} target="_blank" className="b-out b-sm"><i className="ti ti-external-link" />View on site</a>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

/** Newest reactions, with the name and avatar of each person's pass. Ones from before names show a tag like Visitor #3f9a. */
async function ReactionList({ tz, total, fresh }: { tz: string; total: number; fresh: number }) {
  const [list, byEmoji] = await Promise.all([getRecentReactions(200), getReactionTotalsByEmoji()]);
  return (
    <>
      <div className="c c-row" style={{ flexWrap: "wrap", gap: 14 }}>
        <div className="grow"><div className="c-title">{total} reaction{total === 1 ? "" : "s"} in total{fresh ? ` · ${fresh} new` : ""}</div>
          <div className="c-desc" style={{ whiteSpace: "normal" }}>The name and avatar are from the pass each visitor picks in the Terms box. It&apos;s whatever they chose, so it isn&apos;t proof of who they are. Older reactions have only a name, or a tag like Visitor #3f9a.</div></div>
        <div style={{ display: "flex", gap: 14, fontSize: 15 }}>{REACTION_EMOJIS.map((e) => <span key={e}>{e} <b>{byEmoji[e] ?? 0}</b></span>)}</div>
      </div>
      {list.length === 0 && <div className="c" style={{ fontSize: 13, color: "var(--text-muted)" }}>No reactions yet. They show up here the moment someone taps an emoji on your site.</div>}
      {list.map((r: ReactionEvent, i) => (
        <div key={`${r.item_id}-${r.emoji}-${r.visitor}-${i}`} className={`c msg ${r.seen ? "" : "unread"}`}>
          <Did av={r.av} cls="chipi">{r.emoji}</Did>
          <div className="grow" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className="who">{r.visitor}</span>
              <span className="when">reacted {r.emoji} to</span>
              <a href={`/admin/items/${r.item_id}`} className="who" style={{ textDecoration: "underline" }}>{r.title}</a>
              <span className="when">· {r.section_title} · {fmt(r.created_at, tz)}</span>
              {!r.seen && <span className="tagx red">new</span>}
            </div>
            <div className="btns" style={{ marginTop: 8 }}>
              <a href={`/s/${r.section_slug}/${r.item_id}`} target="_blank" className="b-out b-sm"><i className="ti ti-external-link" />View on site</a>
              <a href={`/admin/items/${r.item_id}`} className="b-out b-sm"><i className="ti ti-edit" />Open entry</a>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
