// Read-only lifetime counts. Never print credentials or player identifiers.
require("@next/env").loadEnvConfig(process.cwd(), true);
const { createSign } = require("node:crypto");

async function main() {
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}");
  if (!account.project_id || account.project_id !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || !account.private_key || !account.client_email) {
    throw new Error("Firebase service account is missing or does not match the project.");
  }
  const now = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({ iss: account.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key.replace(/\\n/g, "\n"), "base64url");
  const auth = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }) });
  if (!auth.ok) throw new Error(`Google authentication failed (HTTP ${auth.status}).`);
  const { access_token } = await auth.json();
  const base = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents`;
  async function query(structuredQuery) {
    const response = await fetch(`${base}:runQuery`, { method: "POST", headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery }) });
    if (!response.ok) throw new Error(`Firestore query failed (HTTP ${response.status}).`);
    return (await response.json()).flatMap(row => row.document ? [row.document] : []);
  }
  const players = new Set();
  const modes = { solo: 0, battle: 0 };
  let cursor, count = 0, missingUid = 0, earliest;
  for (;;) {
    const docs = await query({ from: [{ collectionId: "activities" }], select: { fields: ["uid", "mode", "voided", "createdAt"].map(fieldPath => ({ fieldPath })) }, where: { fieldFilter: { field: { fieldPath: "voided" }, op: "EQUAL", value: { booleanValue: false } } }, orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }], limit: 300, ...(cursor ? { startAt: { values: [{ referenceValue: cursor }], before: false } } : {}) });
    for (const doc of docs) {
      const f = doc.fields || {};
      const mode = f.mode?.stringValue;
      if (mode !== "solo" && mode !== "battle") continue;
      count++; modes[mode]++;
      if (f.uid?.stringValue) players.add(f.uid.stringValue); else missingUid++;
      const date = f.createdAt?.timestampValue;
      if (date && (!earliest || date < earliest)) earliest = date;
    }
    if (docs.length < 300) break;
    cursor = docs.at(-1).name;
  }
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), uniquePlayerIds: players.size, completedResults: count, missingUid, modes, earliestCompletedResult: earliest || null }, null, 2));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
