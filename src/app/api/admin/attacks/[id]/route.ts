import { connectDB } from "@/lib/mongodb";
import Attack from "@/models/Attack";

// VULNERABILITY: Auth check only verifies the cookie exists, not its value (IDOR).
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!checkAuth(request)) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    // VULNERABILITY: No input sanitization — stored XSS possible
    const updated = await Attack.findByIdAndUpdate(
      id,
      {
        title: body.title,
        company: body.company,
        country: body.country,
        city: body.city || "",
        coordinates: {
          lat: parseFloat(body.lat) || 0,
          lng: parseFloat(body.lng) || 0,
        },
        attackType: body.attackType,
        industry: body.industry || "",
        summary: body.summary,
        sourceUrl: body.sourceUrl,
        publishedAt: new Date(body.publishedAt),
      },
      { new: true }
    );

    if (!updated) {
      return Response.json({ error: "Attaque introuvable" }, { status: 404 });
    }

    return Response.json({ success: true, attack: updated });
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Stack trace exposed
    return Response.json({ error: e.message, stack: e.stack }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!checkAuth(request)) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await connectDB();

    const deleted = await Attack.findByIdAndDelete(id);

    if (!deleted) {
      return Response.json({ error: "Attaque introuvable" }, { status: 404 });
    }

    return Response.json({ success: true });
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Stack trace exposed
    return Response.json({ error: e.message, stack: e.stack }, { status: 500 });
  }
}
