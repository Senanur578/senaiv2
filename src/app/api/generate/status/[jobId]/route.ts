import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: { jobId: string } }) {
  try {
    const userId = getServerSession(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Since nextjs 15 requires params to be awaited, I'll await it depending on next versions, 
    // but in next 14/13 it's sync. Assuming Next 14 here, but will safely spread.
    const jobId = params.jobId;

    const generation = await prisma.generation.findUnique({
      where: { jobId },
    });

    if (!generation) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (generation.userId !== userId) {
      return NextResponse.json({ error: "Unauthorized access to job" }, { status: 403 });
    }

    return NextResponse.json({
      status: generation.status,
      outputUrls: JSON.parse(generation.outputUrls || "[]"),
      errorMsg: generation.errorMsg,
      progress: generation.status === "completed" ? 100 : (generation.status === "failed" ? 0 : 50),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to get status" }, { status: 500 });
  }
}
