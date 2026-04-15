import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const userId = getServerSession(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const mannequins = await prisma.mannequin.findMany({
      where: { isSystem: true },
    });

    return NextResponse.json(mannequins);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load mannequins" }, { status: 500 });
  }
}
