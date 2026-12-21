import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { editActivity, listActivities } from "@/lib/admin-firestore";
import { COUNTRIES } from "@/lib/locations";


const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const token = new URL(request.url).searchParams.get("pageToken") ?? "";
    return NextResponse.json(await listActivities(token), { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load activities.";
    return NextResponse.json({ error: message }, { status: 503, headers });
  }
}
export async function PATCH(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !(body.country === "Unknown" || COUNTRIES.includes(body.country)) ||
    !Number.isInteger(body.points) || body.points < 0 || body.points > 1050 ||
    typeof body.won !== "boolean" || typeof body.voided !== "boolean") {
    return NextResponse.json({ error: "Invalid activity changes." }, { status: 400, headers });
  }
  try {
    const result = await editActivity(body.id, {
      country: body.country, points: body.points, won: body.won, voided: body.voided,
    });
    return NextResponse.json(result, { headers });
  } catch {
    return NextResponse.json({ error: "Could not save. Refresh and check server access." }, { status: 409, headers });
  }
}
