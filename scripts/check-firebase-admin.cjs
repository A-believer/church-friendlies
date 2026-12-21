// Read-only check. Never prints credentials, tokens, or player data.
require("@next/env").loadEnvConfig(process.cwd(), true);
const { createSign } = require("node:crypto");

async function main() {
  let account;
  try {
    account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "");
    if (!account.project_id || !account.client_email || !account.private_key) throw new Error();
    if (account.project_id !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
      throw new Error("Service account and web app project IDs differ.");
    }
  } catch (error) {
    throw new Error(error.message === "Service account and web app project IDs differ."
      ? error.message : "Service-account JSON is missing or invalid.");
  }
  const now = Math.floor(Date.now() / 1000);
  const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const payload = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email, scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(payload)
    .sign(account.private_key.replace(/\\n/g, "\n"), "base64url");
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${payload}.${signature}`,
    }),
  });
  if (!tokenResponse.ok) throw new Error(`Google authentication failed (HTTP ${tokenResponse.status}).`);
  const { access_token } = await tokenResponse.json();
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents/activities?pageSize=1&orderBy=createdAt%20desc`,
    { headers: { Authorization: `Bearer ${access_token}` } },
  );
  if (!response.ok) throw new Error(`Firestore read failed (HTTP ${response.status}). Check IAM and database settings.`);
  const data = await response.json();
  console.log(`Firestore connection OK. Recent activity present: ${Boolean(data.documents?.length)}.`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
