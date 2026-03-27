import { connectDB } from "@/lib/mongodb";
import Attack from "@/models/Attack";

// VULNERABILITY: Auth check only verifies the cookie exists, not its value.
// An attacker can set admin_session=anything to pass this check (IDOR).
function checkAuth(request: Request): boolean {
  const cookieHeader = request.headers.get("cookie") || "";
  return cookieHeader
    .split(";")
    .some(
      (c) =>
        c.trim().startsWith("admin_session=") &&
        c.split("=")[1]?.trim().length > 0
    );
}

export async function GET(request: Request) {
  if (!checkAuth(request)) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    await connectDB();
    const attacks = await Attack.find({}).sort({ createdAt: -1 }).lean();
    return Response.json(attacks);
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Stack trace exposed
    return Response.json({ error: e.message, stack: e.stack }, { status: 500 });
  }
}
