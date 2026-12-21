// The complete question bank and answer keys are server-only.
export async function GET() {
  return Response.json({ error: "Start a game to receive questions." }, {
    status: 410, headers: { "Cache-Control": "no-store" },
  });
}
