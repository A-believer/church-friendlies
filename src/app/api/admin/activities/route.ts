import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { ACTIVITY_SORTS, editActivity, listActivities, type ActivitySort } from "@/lib/admin-firestore";
import { COUNTRIES } from "@/lib/locations";


const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const params = new URL(request.url).searchParams;
    const sort = params.get("sort") ?? "createdAt";
    const direction = params.get("direction") ?? "desc";
    const filter = params.get("filter") ?? "";
    const country = params.get("country") ?? "";
    const status = params.get("status") ?? "";
    const level = params.get("level") ?? "";
    const search = (params.get("search") ?? "").trim().slice(0, 100);
    if (!ACTIVITY_SORTS.includes(sort as ActivitySort) || !["asc", "desc"].includes(direction)
      || !["", "solo", "battle"].includes(filter) || !["", "active", "voided"].includes(status)
      || !["", "easy", "medium", "hard", "expert", "legacy"].includes(level)
      || (country && country !== "Unknown" && !COUNTRIES.includes(country))) {
      return NextResponse.json({ error: "Invalid table options." }, { status: 400, headers });
    }
    return NextResponse.json(await listActivities(params.get("pageToken") ?? "", sort as ActivitySort, direction as "asc" | "desc", filter, country, status, level, search), { headers });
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
