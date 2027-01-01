"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

/** Shows a short toast when the URL has ?saved=1 or ?deleted=1. */
/** What the Inbox's buttons say once they've worked (`?done=<op>`). */
const DONE: Record<string, string> = {
  allread: "✅ All caught up: messages, reactions and comments are marked as read",
  "reactions-seen": "✅ Reactions marked as seen", "comments-seen": "✅ Comments marked as seen",
  read: "✅ Updated", approve: "📌 The wall is updated", delete: "🗑️ Message deleted",
};
export function Toast() {
  const sp = useSearchParams();
  const saved = sp.get("saved"), deleted = sp.get("deleted"), done = sp.get("done");
  if (done && DONE[done]) return <div key={sp.get("t") ?? done} className="adm-toast" role="status">{DONE[done]}</div>;
  if (!saved && !deleted) return null;
  // each save's value is new, so a new key starts the message again, even on the second save in a row
  return <div key={saved ?? deleted} className="adm-toast" role="status">{saved ? "✅ Saved — it's live on your site" : "🗑️ Deleted"}</div>;
}

/**
 * A button for something risky: it asks in a box first, and only "yes" submits its form.
 * Cancel takes the focus, so an accidental Enter is safe; Esc and a click outside also cancel.
 * `when` makes it ask only if there's something to lose; `label` names a button whose words are hidden on phones.
 */
export function ConfirmSubmit({ title, message, yes = "Yes, continue", children, className = "b-danger", when, label }: { title: string; message: string; yes?: string; children: React.ReactNode; className?: string; when?: () => boolean; label?: string }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const close = () => box.current?.close();
  return (
    <>
      <button ref={trigger} type="button" className={className} title={label} aria-label={label} onClick={() => { if (when && !when()) { trigger.current?.form?.requestSubmit(); return; } box.current?.showModal(); cancel.current?.focus(); }}>{children}</button>
      <dialog ref={box} className="info-dlg confirm-dlg" aria-label={title} onClick={(e) => { if (e.target === box.current) close(); }}>
        <div className="confirm-in">
          <span className="confirm-ico" aria-hidden="true"><i className="ti ti-alert-triangle" /></span>
          <b>{title}</b>
          <p>{message}</p>
          <div className="confirm-btns">
            <button ref={cancel} type="button" className="b-out" onClick={close}>Cancel</button>
            <button type="button" className="b-yes" onClick={() => { close(); trigger.current?.form?.requestSubmit(); }}><i className="ti ti-check" />{yes}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Chips with add / remove / reorder (by dragging). Saved as one item per line in a hidden input. */
export function ChipsEditor({ name, initial, placeholder }: { name: string; initial: string[]; placeholder?: string }) {
  const [chips, setChips] = useState(initial);
  const [val, setVal] = useState("");
  const drag = useRef<number | null>(null);
  const add = () => { const v = val.trim(); if (v) { setChips((c) => [...c, v]); setVal(""); } };
  return (
    <div>
      <input type="hidden" name={name} value={chips.join("\n")} />
      <div className="chips">
        {chips.map((c, i) => (
          <span key={i + c} className="ch" draggable style={{ cursor: "grab" }}
            onDragStart={() => (drag.current = i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              const from = drag.current; drag.current = null;
              if (from === null || from === i) return;
              setChips((cs) => { const n = [...cs]; const [m] = n.splice(from, 1); n.splice(i, 0, m); return n; });
            }}>
            {c}
            <button type="button" aria-label={`Remove ${c}`} onClick={() => setChips((cs) => cs.filter((_, j) => j !== i))}><i className="ti ti-x" /></button>
          </span>
        ))}
        {chips.length === 0 && <span style={{ fontSize: 12, color: "var(--text-faint)" }}>None yet</span>}
      </div>
      <div className="chip-add">
        <input className="inp" value={val} placeholder={placeholder ?? "Add…"} onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="b-dark b-sm" onClick={add}><i className="ti ti-plus" />Add</button>
      </div>
    </div>
  );
}

type Row = { label: string; url: string; icon?: string };

/** Tells whoever is listening (the live editor) each time a list changes, but not when it's first shown. */
function useChanged<T>(value: T, onChange?: (value: T) => void) {
  const first = useRef(true);
  const tell = useRef(onChange);
  tell.current = onChange;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    tell.current?.(value);
  }, [value]);
}

/** Button / link rows (label + URL, optional icon). Saved as JSON in a hidden input. */
export function LinksEditor({ name, initial, withIcon, addLabel = "Add button", onChange }: { name: string; initial: Row[]; withIcon?: boolean; addLabel?: string; onChange?: (rows: Row[]) => void }) {
  const [rows, setRows] = useState<Row[]>(initial);
  useChanged(rows, onChange);
  const set = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const move = (i: number, d: number) => setRows((rs) => {
    const j = i + d; if (j < 0 || j >= rs.length) return rs;
    const c = [...rs]; [c[i], c[j]] = [c[j], c[i]]; return c;
  });
  return (
    <div className="rows-ed">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.map((r, i) => (
        <div key={i} className={`r ${withIcon ? "social" : ""}`}>
          {withIcon && (
            <select value={r.icon ?? "link"} onChange={(e) => set(i, "icon", e.target.value)} aria-label="Icon">
              {SOCIAL_ICONS.map((s) => <option key={s} value={s}>{s.replace("brand-", "")}</option>)}
            </select>
          )}
          <input className="inp" placeholder="Label" value={r.label} onChange={(e) => set(i, "label", e.target.value)} />
          <input className="inp" placeholder="https://… or mailto:…" value={r.url} onChange={(e) => set(i, "url", e.target.value)} />
          <button type="button" className="adm-iconbtn" onClick={() => move(i, -1)} aria-label="Move up"><i className="ti ti-arrow-up" /></button>
          <button type="button" className="adm-iconbtn" onClick={() => move(i, 1)} aria-label="Move down"><i className="ti ti-arrow-down" /></button>
          <button type="button" className="adm-iconbtn" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label="Remove"><i className="ti ti-trash" /></button>
        </div>
      ))}
      <div><button type="button" className="b-out b-sm" onClick={() => setRows((rs) => [...rs, { label: "", url: "", icon: withIcon ? "link" : undefined }])}><i className="ti ti-plus" />{addLabel}</button></div>
    </div>
  );
}

const SOCIAL_ICONS = ["mail", "brand-github", "brand-linkedin", "brand-x", "brand-instagram", "brand-facebook", "brand-youtube", "brand-tiktok",
  "brand-discord", "brand-telegram", "brand-whatsapp", "brand-medium", "brand-spotify", "brand-kaggle", "brand-leetcode", "world", "link", "phone", "file-cv"];

/**
 * Uploads one file and returns its public URL. Photos are resized in the browser first (max 1800px).
 * With Vercel Blob connected (useBlob), files go straight to Blob storage (videos up to 200 MB);
 * otherwise they are stored in the database through /api/upload.
 */
export async function uploadFile(f: File, useBlob: boolean, onProgress?: (pct: number) => void): Promise<string> {
  let body: Blob = f;
  let name = f.name || "file";
  if (f.type.startsWith("image/") && f.type !== "image/gif") {
    body = await shrink(f, 1800);
    name = name.replace(/\.\w+$/, "") + (body.type === "image/webp" ? ".webp" : body.type === "image/png" ? ".png" : ".jpg");
  }
  if (useBlob) {
    const { upload } = await import("@vercel/blob/client");
    const safe = name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+/, "").slice(-80) || "file";
    const r = await upload(`media/${safe}`, body, {
      access: "public", handleUploadUrl: "/api/blob", contentType: body.type || f.type,
      multipart: body.size > 25 * 1024 * 1024, onUploadProgress: (p) => onProgress?.(Math.round(p.percentage)),
    });
    return r.url;
  }
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      try { const d = JSON.parse(xhr.responseText); if (xhr.status < 300 && d.url) resolve(d.url); else reject(new Error(d.error || "Upload failed")); }
      catch { reject(new Error(xhr.status === 413 ? "File is too large." : "Upload failed")); }
    };
    xhr.onerror = () => reject(new Error("Network error. Check your connection and try again."));
    const fd = new FormData();
    fd.append("file", body, name);
    xhr.send(fd);
  });
}

type MediaItem = { url: string; type: "image" | "video" | "pdf" | "audio"; thumb?: string; name?: string };
type Job = { key: string; name: string; pct: number; err?: string };
const isVideoUrl = (u: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u);
const isPdfUrl = (u: string) => /\.pdf(\?|#|$)/i.test(u);
const isAudioUrl = (u: string) => /\.(mp3|m4a|aac|wav|ogg|oga|flac)(\?|#|$)/i.test(u);
/** A PDF's first page as a picture of its own, stored next to it; "" if the file can't be read (a locked PDF). */
const pdfThumb = async (src: File | string, base: string, useBlob: boolean) => {
  const { pdfFirstPage } = await import("./pdfThumb");
  const page = await pdfFirstPage(src);
  if (!page) return "";
  return uploadFile(new File([page], `${base}-page-1.webp`, { type: "image/webp" }), useBlob).catch(() => "");
};

/** A still from a video, stored next to it, so cards that go through pictures can show it before anyone plays it; "" if this browser can't read the video. */
const videoThumb = async (src: File, base: string, useBlob: boolean) => {
  const { videoStill } = await import("./videoStill");
  const still = await videoStill(src);
  return still ? uploadFile(new File([still], `${base}-still.jpg`, { type: "image/jpeg" }), useBlob).catch(() => "") : "";
};

/** Photos, videos and PDFs for an entry: upload several at once, drag files in, reorder, choose the cover (first), remove. */
export function MediaField({ name, initial, useBlob, maxVideoMb, allowAudio = false, onChange }: { name: string; initial: MediaItem[]; useBlob: boolean; maxVideoMb: number; allowAudio?: boolean; onChange?: (items: MediaItem[]) => void }) {
  const [items, setItems] = useState<MediaItem[]>(initial);
  useChanged(items, onChange);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [link, setLink] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const guard = useRef<HTMLInputElement>(null);
  const busy = jobs.some((j) => !j.err);

  // stop the form from saving while files are still uploading
  useEffect(() => { guard.current?.setCustomValidity(busy ? "Please wait until the uploads finish." : ""); }, [busy]);

  const onFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []).slice(0, Math.max(0, 30 - items.length));
    for (const f of list) {
      const key = Math.random().toString(36).slice(2);
      const video = f.type.startsWith("video/");
      const pdf = f.type === "application/pdf";
      const sound = allowAudio && f.type.startsWith("audio/");
      setJobs((j) => [...j, { key, name: f.name, pct: 0 }]);
      try {
        if (!video && !pdf && !sound && !f.type.startsWith("image/")) throw new Error(`${f.name}: only photos, videos${allowAudio ? ", sound files" : ""} and PDFs`);
        if ((video || pdf || sound) && f.size > maxVideoMb * 1024 * 1024) throw new Error(`${f.name}: ${video ? "videos" : sound ? "sound files" : "PDFs"} can be up to ${maxVideoMb} MB here`);
        const base = f.name.replace(/\.\w+$/, "");
        const thumb = pdf ? await pdfThumb(f, base, useBlob) : video ? await videoThumb(f, base, useBlob) : "";
        const url = await uploadFile(f, useBlob, (pct) => setJobs((j) => j.map((x) => (x.key === key ? { ...x, pct } : x))));
        setItems((m) => [...m, sound ? { url, type: "audio", name: base } : pdf ? { url, type: "pdf", name: base, ...(thumb ? { thumb } : {}) } : { url, type: video ? "video" : "image", ...(thumb ? { thumb } : {}) }]);
        setJobs((j) => j.filter((x) => x.key !== key));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Upload failed";
        setJobs((j) => j.map((x) => (x.key === key ? { ...x, err: msg.startsWith(f.name) ? msg : `${f.name}: ${msg}` } : x)));
      }
    }
    if (input.current) input.current.value = "";
  };
  const move = (i: number, d: number) => setItems((m) => { const j = i + d; if (j < 0 || j >= m.length) return m; const c = [...m]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const cover = (i: number) => setItems((m) => [m[i], ...m.filter((_, k) => k !== i)]);
  const coverAt = items.findIndex((m) => m.type !== "audio");
  const addLink = () => {
    const u = link.trim();
    if (!/^(https?:\/\/|\/)/i.test(u)) return;
    if (allowAudio && isAudioUrl(u)) {
      setItems((m) => [...m, { url: u, type: "audio", name: decodeURIComponent(u.split(/[?#]/)[0].split("/").pop() ?? "").replace(/\.\w+$/, "") }]);
      setLink("");
      return;
    }
    if (isPdfUrl(u)) {
      const base = decodeURIComponent(u.split(/[?#]/)[0].split("/").pop() ?? "").replace(/\.\w+$/, "") || "PDF";
      setItems((m) => [...m, { url: u, type: "pdf", name: base }]);
      // the picture of its first page follows if that site allows it to be read; otherwise the card shows a drawn PDF tile
      pdfThumb(u, base, useBlob).then((thumb) => { if (thumb) setItems((m) => m.map((x) => (x.url === u ? { ...x, thumb } : x))); });
    } else setItems((m) => [...m, { url: u, type: isVideoUrl(u) ? "video" : "image" }]);
    setLink("");
  };

  return (
    <div className="media-ed">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <input ref={guard} className="media-guard" tabIndex={-1} aria-hidden value="" onChange={() => {}} required={busy} />
      <div className={`media-grid ${over ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}>
        {items.map((m, i) => (
          <div key={m.url + i} className="media-tile">
            {m.type === "audio" ? <div className="mt-pdf mt-audio"><i className="ti ti-music" /><span>{m.name || "Sound"}</span><audio src={m.url} controls preload="none" /></div>
              : m.type === "video" ? <video src={`${m.url}#t=0.1`} muted playsInline preload="metadata" />
              : m.type === "pdf" && !m.thumb ? <div className="mt-pdf"><i className="ti ti-file-type-pdf" /><span>{m.name || "PDF"}</span></div>
              : <img src={m.type === "pdf" ? m.thumb : m.url} alt="" style={m.type === "pdf" ? { objectPosition: "top" } : undefined} />}
            {i === coverAt && <span className="mt-badge cover">Cover</span>}
            {m.type === "audio" && <span className="mt-badge vid"><i className="ti ti-music" />Sound</span>}
            {m.type === "video" && <span className="mt-badge vid"><i className="ti ti-player-play-filled" />Video</span>}
            {m.type === "pdf" && <span className="mt-badge pdf">PDF</span>}
            <div className="mt-actions">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" title="Move earlier"><i className="ti ti-arrow-left" /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move later" title="Move later"><i className="ti ti-arrow-right" /></button>
              {i !== coverAt && m.type !== "audio" && <button type="button" onClick={() => cover(i)} aria-label="Make this the cover" title="Make this the cover"><i className="ti ti-star" /></button>}
              <a href={m.url} target="_blank" aria-label="Open" title="Open"><i className="ti ti-eye" /></a>
              <button type="button" onClick={() => setItems((x) => x.filter((_, k) => k !== i))} aria-label="Remove" title="Remove"><i className="ti ti-x" /></button>
            </div>
          </div>
        ))}
        {jobs.map((j) => (
          <div key={j.key} className={`media-tile job ${j.err ? "failed" : ""}`}>
            {j.err ? <i className="ti ti-alert-triangle" /> : <i className="ti ti-loader-2 spin" />}
            <small>{j.err ?? `${j.name} · ${j.pct}%`}</small>
            {!j.err && <div className="mt-bar"><i style={{ width: `${j.pct}%` }} /></div>}
            {j.err && <button type="button" className="b-out b-sm" onClick={() => setJobs((x) => x.filter((y) => y.key !== j.key))}>Dismiss</button>}
          </div>
        ))}
        {items.length + jobs.length < 30 && (
          <button type="button" className="media-add" onClick={() => input.current?.click()}>
            <i className="ti ti-photo-plus" /><b>{allowAudio ? "Add photos, videos, sound or PDFs" : "Add photos, videos or PDFs"}</b><small>or drop files here</small>
          </button>
        )}
      </div>
      <div className="media-link">
        <input className="inp" value={link} onChange={(e) => setLink(e.target.value)} placeholder={allowAudio ? "…or paste a photo, video, sound or PDF link (https://…)" : "…or paste a photo, video or PDF link (https://…)"}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addLink(); } }} />
        <button type="button" className="b-out b-sm" onClick={addLink} disabled={!link.trim()}><i className="ti ti-link" />Add link</button>
      </div>
      <div className="hint">
        <b className="media-count">{items.length} of 30</b> · The first one is the cover, and it&apos;s fitted to the card for you. Photos are resized automatically. {allowAudio && "Sound files (MP3, M4A, WAV, OGG, FLAC) play on the card. "}Videos (MP4, WebM, MOV) and PDFs up to {maxVideoMb} MB
        {useBlob ? "." : " here. Bigger files need Vercel Blob storage."}{busy && " · Uploading… wait before saving."}
      </div>
      <input ref={input} type="file" hidden multiple accept={`image/*,video/mp4,video/webm,video/quicktime,application/pdf${allowAudio ? ",audio/*" : ""}`} onChange={(e) => onFiles(e.target.files)} />
    </div>
  );
}

/** Upload a single image or PDF (profile photo, résumé). Images are resized in the browser first, so uploads stay small. */
export function UploadField({ name, initial, kind = "image", shape = "round", fallback, useBlob = false, onChange }:
  { name: string; initial: string; kind?: "image" | "pdf"; shape?: "round" | "wide" | "sq"; fallback?: React.ReactNode; useBlob?: boolean; onChange?: (url: string) => void }) {
  const [url, setUrlState] = useState(initial);
  const setUrl = (u: string) => { setUrlState(u); onChange?.(u); };
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setErr(""); setBusy(true);
    try {
      setUrl(await uploadFile(f, useBlob));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };

  return (
    <div>
      <input type="hidden" name={name} value={url} />
      <div className="upl">
        <div className={`thumb ${shape === "wide" ? "wide" : ""} ${kind === "pdf" || shape === "sq" ? "sq" : ""}`}>
          {kind === "pdf" ? <i className="ti ti-file-cv" /> : url ? <img src={url} alt="" /> : (fallback ?? <i className="ti ti-photo" style={{ fontSize: 20 }} />)}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="btns">
            <button type="button" className="b-dark b-sm" onClick={() => input.current?.click()} disabled={busy}>
              <i className={`ti ${busy ? "ti-loader-2" : "ti-upload"}`} />{busy ? "Uploading…" : url ? "Replace" : "Upload"}
            </button>
            {url && <a href={url} target="_blank" className="b-out b-sm"><i className="ti ti-eye" />Preview</a>}
            {url && <button type="button" className="b-out b-sm" onClick={() => setUrl("")}><i className="ti ti-x" />Remove</button>}
          </div>
          <input className="inp" style={{ marginTop: 8, fontSize: 11.5 }} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste a link (https://…)" />
          {err && <div className="err" style={{ marginTop: 4 }}>{err}</div>}
        </div>
      </div>
      <input ref={input} type="file" hidden accept={kind === "pdf" ? "application/pdf" : "image/*"} onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}

/** ⓘ button: a pop-up explaining a feature (what it does, how to use it) with a Preview link to the live site. */
export function InfoTip({ help, on }: { help: { title: string; what: string; how: string[]; preview?: string }; on?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" className="info-btn" aria-label={`About: ${help.title}`} title="What is this?" onClick={() => ref.current?.showModal()}>i</button>
      <dialog ref={ref} className="info-dlg" aria-label={help.title} onClick={(e) => { if (e.target === ref.current) close(); }}>
        <div className="info-in">
          <div className="info-h">
            <b>{help.title}</b>
            {on !== undefined && <span className={`tagx ${on ? "" : "amber"}`}>{on ? "on" : "off"}</span>}
            <button type="button" className="adm-iconbtn" aria-label="Close" onClick={close}><i className="ti ti-x" /></button>
          </div>
          <h4>What it does</h4>
          <p>{help.what}</p>
          <h4>How to use it</h4>
          <ol>{help.how.map((s, i) => <li key={i}>{s}</li>)}</ol>
          {on === false && <p className="info-warn"><i className="ti ti-alert-circle" /> It&apos;s switched off right now. Switch it on and press Save appearance, then preview.</p>}
          <div className="btns">
            {help.preview && (
              <a className="b-mint b-sm" href={help.preview} target="_blank" rel="noopener"><i className="ti ti-player-play" />Preview on your site</a>
            )}
            <button type="button" className="b-out b-sm" onClick={close}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Copies text (e.g. an email address) and briefly shows "Copied". */
export function CopyButton({ text, label = "Copy", className = "b-out b-sm" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); }
    catch { window.prompt("Copy this:", text); return; }
    setDone(true); setTimeout(() => setDone(false), 1500);
  };
  return (
    <button type="button" className={className} onClick={copy}>
      <i className={`ti ${done ? "ti-check" : "ti-copy"}`} />{done ? "Copied" : label}
    </button>
  );
}

async function shrink(file: File, max: number): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file; // e.g. HEIC on Windows: the server will say if the type isn't supported
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  // cut-out pictures keep their transparency (JPEG can't); everything else becomes a small JPEG
  let clear = false;
  if (file.type !== "image/jpeg") {
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { clear = true; break; }
  }
  return new Promise((res) => (clear ? c.toBlob((b) => res(b ?? file), "image/webp", 0.92) : c.toBlob((b) => res(b ?? file), "image/jpeg", 0.85)));
}
