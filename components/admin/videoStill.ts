/**
 * Takes a still from a video in the dashboard's browser when it's added: the drawn cards show pictures (components/site/CardSides.tsx), so a video stands there as
 * its still until someone presses play. A little way in, because a first frame is often black. Null if this browser can't read the video.
 */
export async function videoStill(file: File, most = 1280): Promise<Blob | null> {
  const url = URL.createObjectURL(file), v = document.createElement("video");
  const once = (type: string, ms: number) => new Promise<void>((ok, no) => {
    const t = setTimeout(() => no(new Error("late")), ms);
    v.addEventListener(type, () => { clearTimeout(t); ok(); }, { once: true });
    v.addEventListener("error", () => { clearTimeout(t); no(new Error("unreadable")); }, { once: true });
  });
  try {
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    await once("loadeddata", 15000);
    const at = once("seeked", 8000);
    v.currentTime = Math.min(1, (v.duration || 2) * 0.3);
    await at;
    const s = Math.min(1, most / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    return await new Promise<Blob | null>((done) => c.toBlob(done, "image/jpeg", 0.85));
  } catch {
    return null;
  } finally {
    v.removeAttribute("src"); v.load();
    URL.revokeObjectURL(url);
  }
}
