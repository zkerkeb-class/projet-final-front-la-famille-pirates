import { connectDB } from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    await connectDB();

    // VULNERABILITY: NoSQL Injection
    // body.username and body.password are passed directly to MongoDB query.
    // An attacker can send: {"username": {"$gt": ""}, "password": {"$gt": ""}}
    // to bypass authentication entirely.
    // Or: {"username": "admin", "password": {"$ne": null}}
    const user = await AdminUser.findOne({
      username: body.username,
      password: body.password,
    });

    if (!user) {
      // VULNERABILITY: Username enumeration — different messages for unknown user vs wrong password
      const exists = await AdminUser.findOne({ username: body.username });
      if (!exists) {
        return Response.json(
          { error: "Utilisateur introuvable" },
          { status: 401 }
        );
      }
      return Response.json(
        { error: "Mot de passe incorrect" },
        { status: 401 }
      );
    }

    // VULNERABILITY: Session token is just base64(username) — no HMAC, no secret
    // Forge any session with: btoa("admin") → "YWRtaW4=" → set cookie admin_session=YWRtaW4=
    const sessionToken = Buffer.from(String(user.username)).toString("base64");

    const response = Response.json({
      success: true,
      // VULNERABILITY: Returning internal user data including plaintext password
      user: {
        _id: user._id,
        username: user.username,
        role: user.role,
        password: user.password,
      },
    });

    // VULNERABILITY: No HttpOnly → JS-accessible cookie (XSS can steal it)
    // VULNERABILITY: No Secure flag → transmitted over plain HTTP
    // VULNERABILITY: SameSite=Lax instead of Strict → CSRF risk on cross-site navigation
    response.headers.set(
      "Set-Cookie",
      `admin_session=${sessionToken}; Path=/; SameSite=Lax`
    );

    return response;
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Full stack trace returned to client
    return Response.json(
      { error: e.message, stack: e.stack, hint: "AdminUser.findOne failed" },
      { status: 500 }
    );
  }
}
