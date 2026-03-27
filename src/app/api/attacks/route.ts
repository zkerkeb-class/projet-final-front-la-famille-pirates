import { NextRequest, NextResponse } from "next/server";
import { seedAttacks } from "@/lib/seed-data";

async function getAttacksFromDB(query: Record<string, unknown>) {
  const { connectDB } = await import("@/lib/mongodb");
  const Attack = (await import("@/models/Attack")).default;
  await connectDB();
  return await Attack.find(query).sort({ publishedAt: -1 }).lean();
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const period = searchParams.get("period") || "30d";
  const type = searchParams.get("type");
  const country = searchParams.get("country");

  // Build date filter (period="all" disables date filtering)
  const now = new Date();
  const dateFilter = new Date();
  switch (period) {
    case "24h":
      dateFilter.setHours(now.getHours() - 24);
      break;
    case "7d":
      dateFilter.setDate(now.getDate() - 7);
      break;
    case "30d":
      dateFilter.setDate(now.getDate() - 30);
      break;
    case "all":
    default:
      dateFilter.setFullYear(2000); // no effective date filter
      break;
  }

  // Try MongoDB first, fall back to seed data
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: Record<string, any> = {
      publishedAt: { $gte: dateFilter },
    };
    if (type) query.attackType = { $in: type.split(",") };
    if (country) query.country = country;

    const attacks = await getAttacksFromDB(query);
    return NextResponse.json(attacks);
  } catch {
    // No MongoDB available — filter seed data in memory
    let attacks = seedAttacks
      .filter((a) => new Date(a.publishedAt) >= dateFilter)
      .map((a, i) => ({ ...a, _id: String(i) }));

    if (type) {
      const types = type.split(",");
      attacks = attacks.filter((a) => types.includes(a.attackType));
    }
    if (country) {
      attacks = attacks.filter((a) => a.country === country);
    }

    attacks.sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    return NextResponse.json(attacks);
  }
}
