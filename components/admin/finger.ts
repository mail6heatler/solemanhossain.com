// The browser's side of signing in with a finger or face (lib/fingerprint.ts checks it): the browser asks the device, the device asks its owner.
// Nothing about the finger or face comes back, only a signature.
import type { Question } from "@/lib/fingerprint";

const out = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const into = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** can this device check who's there by itself: a fingerprint reader, a face camera, or its own screen lock */
export const canScan = async () => { try { return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } };

export async function scan(q: Question) {
  const c = (await navigator.credentials.get({ publicKey: { challenge: into(q.ch), rpId: q.rp, userVerification: "required", timeout: 60_000, allowCredentials: [{ type: "public-key", id: into(q.id), transports: ["internal"] }] } })) as PublicKeyCredential;
  const r = c.response as AuthenticatorAssertionResponse;
  return { id: out(c.rawId), data: out(r.clientDataJSON), auth: out(r.authenticatorData), sig: out(r.signature) };
}

/** `label` is what the device calls it in its own list. Never the login name: some devices copy that list to the owner's Google or Apple account */
export async function enroll(q: Question, label: string) {
  const c = (await navigator.credentials.create({ publicKey: {
    challenge: into(q.ch), rp: { id: q.rp, name: "Dashboard" }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: label, displayName: label },
    pubKeyCredParams: [-7, -8, -257].map((alg) => ({ type: "public-key" as const, alg })), attestation: "none", timeout: 60_000,
    // this device's own reader, not a USB key or another phone; and not listed as a login of its own where the device lets us choose
    authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "discouraged", userVerification: "required" },
  } })) as PublicKeyCredential;
  const r = c.response as AuthenticatorAttestationResponse, key = r.getPublicKey();
  if (!key) throw new Error("no key");
  return { id: out(c.rawId), data: out(r.clientDataJSON), auth: out(r.getAuthenticatorData()), key: out(key), alg: r.getPublicKeyAlgorithm() };
}
