import { connectDB } from "@/lib/mongodb";
import Attack from "@/models/Attack";

export async function POST(request: Request) {
  // VULNERABILITY: Auth check only verifies the cookie exists, not its value.
  // An attacker can set admin_session=anything to pass this check.
  // The session is base64(username) with no signature — trivially forgeable.
  const cookieHeader = request.headers.get("cookie") || "";
  const hasSession = cookieHeader
    .split(";")
    .some((c) => c.trim().startsWith("admin_session=") && c.includes("=") && c.split("=")[1]?.trim().length > 0);

  if (!hasSession) {
    return Response.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const body = await request.json();

    await connectDB();

    // VULNERABILITY: No input sanitization — XSS payloads stored as-is in MongoDB.
    // If any component on the main site renders title/summary without escaping → Stored XSS.
    const attack = new Attack({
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
      // CVE / NVD enrichment (passed from dashboard if available)
      cveId: body.cveId || undefined,
      cvssScore: body.cvssScore || undefined,
      cvssSeverity: body.cvssSeverity || undefined,
      cvssVector: body.cvssVector || undefined,
      cvssComplexity: body.cvssComplexity || undefined,
      cvssPrivileges: body.cvssPrivileges || undefined,
      cwes: body.cwes || [],
      references: body.references || [],
    });

    await attack.save();

    return Response.json({ success: true, attackId: attack._id });
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Stack trace exposed
    return Response.json({ error: e.message, stack: e.stack }, { status: 500 });
  }
}
