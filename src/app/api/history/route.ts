import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const userId = getServerSession(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const history = await prisma.generation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const parsedHistory = history.map(item => ({
      ...item,
      outputUrls: JSON.parse(item.outputUrls || "[]"),
      inputUrls: JSON.parse(item.inputUrls || "[]")
    }));

    return NextResponse.json(parsedHistory);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load history" }, { status: 500 });
  }
}
