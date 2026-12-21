import { isAdmin } from "@/lib/admin-auth";
import { adminProgression } from "@/lib/admin-progression";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return Response.json({ error: "Sign in required." }, { status: 401, headers });
  try { return Response.json(await adminProgression(), { headers }); }
  catch { return Response.json({ error: "Progression data could not be loaded." }, { status: 503, headers }); }
}
