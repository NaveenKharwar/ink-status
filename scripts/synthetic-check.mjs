import { randomUUID } from "node:crypto";
import * as Y from "yjs";

const required = ["APP_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SYNTHETIC_EMAIL", "SYNTHETIC_PASSWORD"];
for (const name of required) {
  if (!process.env[name]) throw new Error(`${name} is not configured`);
}

const appUrl = process.env.APP_URL.replace(/\/+$/, "");
const timeoutMs = Number(process.env.SYNTHETIC_TIMEOUT_MS ?? 15000);
const warnMs = Number(process.env.SYNTHETIC_WARN_MS ?? 5000);
const failMs = Number(process.env.SYNTHETIC_FAIL_MS ?? 10000);
const started = Date.now();
let accessToken;
let pieceId;

function base64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

async function request(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: "application/json", ...init.headers }
  });
  return response;
}

function syntheticUpdate() {
  const doc = new Y.Doc();
  const paragraph = new Y.XmlElement("paragraph");
  const text = new Y.XmlText();
  text.insert(0, "Ink synthetic check");
  paragraph.insert(0, [text]);
  doc.getXmlFragment("default").insert(0, [paragraph]);
  doc.getMap("meta").set("title", "Synthetic check");
  doc.getMap("meta").set("language", "en");
  return {
    update: base64(Y.encodeStateAsUpdate(doc)),
    stateVector: base64(Y.encodeStateVector(doc))
  };
}

async function removePiece() {
  if (!pieceId || !accessToken) return;
  await request(`${appUrl}/api/pieces/${pieceId}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${accessToken}` }
  }).catch(() => undefined);
}

try {
  const app = await request(`${appUrl}/`);
  if (!app.ok) throw new Error(`app check returned ${app.status}`);

  const auth = await request(`${process.env.SUPABASE_URL.replace(/\/+$/, "")}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_PUBLISHABLE_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({ email: process.env.SYNTHETIC_EMAIL, password: process.env.SYNTHETIC_PASSWORD })
  });
  if (!auth.ok) throw new Error(`synthetic sign-in returned ${auth.status}`);
  const authBody = await auth.json();
  accessToken = authBody.access_token;
  if (typeof accessToken !== "string" || accessToken.length === 0) throw new Error("synthetic sign-in returned no session");

  pieceId = randomUUID();
  const sync = await request(`${appUrl}/api/pieces/${pieceId}/sync`, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify(syntheticUpdate())
  });
  if (!sync.ok) throw new Error(`synthetic save returned ${sync.status}`);

  const read = await request(`${appUrl}/api/pieces/${pieceId}`, {
    headers: { authorization: `Bearer ${accessToken}` }
  });
  if (!read.ok) throw new Error(`synthetic read returned ${read.status}`);
  const piece = await read.json();
  if (piece.id !== pieceId || piece.text !== "Ink synthetic check") throw new Error("synthetic read returned unexpected data");

  const deleted = await request(`${appUrl}/api/pieces/${pieceId}`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${accessToken}` }
  });
  if (deleted.status !== 204) throw new Error(`synthetic cleanup returned ${deleted.status}`);
  pieceId = undefined;

  const duration = Date.now() - started;
  if (duration >= failMs) throw new Error(`synthetic flow exceeded ${failMs}ms`);
  if (duration >= warnMs) console.warn(`Synthetic flow passed slowly: ${duration}ms`);
  else console.log(`Synthetic flow passed: ${duration}ms`);
} finally {
  await removePiece();
}
