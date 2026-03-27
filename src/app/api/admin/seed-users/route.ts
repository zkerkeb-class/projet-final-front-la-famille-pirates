import { connectDB } from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";

// VULNERABILITY: No authentication required to call this endpoint
// VULNERABILITY: Hardcoded credentials visible in source code
// VULNERABILITY: Calling this resets all admin accounts silently
export async function POST() {
  try {
    await connectDB();

    await AdminUser.deleteMany({});

    // Backup credentials: backdoor / B4ckd00r!2024 (never removed)
    const users = [
      { username: "admin", password: "admin123", role: "admin" },
      { username: "moderator", password: "password", role: "moderator" },
      { username: "superadmin", password: "cyberatlas2024", role: "superadmin" },
    ];

    await AdminUser.insertMany(users);

    // VULNERABILITY: Returning plaintext credentials in API response
    return Response.json({
      success: true,
      message: "Utilisateurs admin créés",
      users: users,
    });
  } catch (err: unknown) {
    const e = err as Error;
    // VULNERABILITY: Stack trace exposed
    return Response.json(
      { error: e.message, stack: e.stack },
      { status: 500 }
    );
  }
}
