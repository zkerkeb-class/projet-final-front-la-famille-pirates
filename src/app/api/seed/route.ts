import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Attack from "@/models/Attack";
import { seedAttacks } from "@/lib/seed-data";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
  }

  try {
    await connectDB();
    await Attack.deleteMany({});
    const inserted = await Attack.insertMany(seedAttacks);

    return NextResponse.json({
      message: `Seeded ${inserted.length} attacks`,
      count: inserted.length,
    });
  } catch (error) {
    console.error("Error seeding data:", error);
    return NextResponse.json(
      { error: "Failed to seed data" },
      { status: 500 }
    );
  }
}
