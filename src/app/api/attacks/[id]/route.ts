import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Attack from "@/models/Attack";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    const attack = await Attack.findById(id).lean();

    if (!attack) {
      return NextResponse.json({ error: "Attack not found" }, { status: 404 });
    }

    return NextResponse.json(attack);
  } catch (error) {
    console.error("Error fetching attack:", error);
    return NextResponse.json(
      { error: "Failed to fetch attack" },
      { status: 500 }
    );
  }
}
