// Check filenames and recognizable credentials without printing their values.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const failures = new Set();
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : entry.isFile() ? [file] : [];
  });
}
let files;
try {
  files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
} catch {
  files = [...walk("src"), ...walk("public")];
}
files.push(...walk("public"));
const privateKey = /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----[\s\\n]+[A-Za-z0-9+/=\\n\r\n]{40,}/;
for (const file of new Set(files)) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
  if (/\.(?:pem|p12|pfx)$/i.test(file) || /(?:firebase-adminsdk|service-account).*\.json$/i.test(file)) {
    failures.add(file); continue;
  }
  if (fs.statSync(file).size > 5_000_000) continue;
  const content = fs.readFileSync(file, "utf8");
  if (privateKey.test(content) || (/"type"\s*:\s*"service_account"/.test(content) && /"private_key"\s*:/.test(content))) failures.add(file);
}
for (const key of Object.keys(process.env)) {
  if (/^NEXT_PUBLIC_.*(?:SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ACCOUNT|CREDENTIAL|TOKEN)/i.test(key) && process.env[key]) failures.add(`environment variable ${key}`);
}
if (process.argv.includes("--build")) {
  const secrets = ["ADMIN_PASSWORD", "ADMIN_SESSION_SECRET", "FIREBASE_SERVICE_ACCOUNT_JSON"]
    .map(key => process.env[key]).filter(value => value && value.length >= 12);
  let account;
  try { account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}"); } catch {}
  if (account?.private_key) secrets.push(account.private_key, account.private_key.replace(/\n/g, "\\n"));
  for (const file of walk(".next/static")) {
    const content = fs.readFileSync(file, "utf8");
    if (privateKey.test(content) || secrets.some(secret => content.includes(secret))) failures.add(file);
  }
}
if (failures.size) {
  console.error("Potential credentials detected in:");
  for (const file of failures) console.error(" - " + file);
  process.exitCode = 1;
} else console.log("Credential exposure checks passed.");
