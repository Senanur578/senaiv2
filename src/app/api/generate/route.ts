import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { reserveCredits, CREDIT_COSTS } from "@/lib/credits";
import { imageGenerationQueue } from "@/lib/queue";

export async function POST(req: Request) {
  try {
    const userId = getServerSession(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { type, productName, prompt, quality, mannequinId, inputUrls } = body;

    let cost = CREDIT_COSTS[type] || 1.0;
    if (quality === "2k") cost += CREDIT_COSTS["quality_2k"];
    if (quality === "4k") cost += CREDIT_COSTS["quality_4k"];

    const reserved = await reserveCredits(userId, cost);
    if (!reserved) {
      return NextResponse.json({ error: "Insufficient credits" }, { status: 402 });
    }

    const generation = await prisma.generation.create({
      data: {
        userId,
        // using cuid for jobId internally handled by Prisma but we can specify it
        jobId: require("crypto").randomUUID(),
        type,
        creditCost: cost,
        productName,
        prompt,
        quality: quality || "1k",
        mannequinId,
        inputUrls: JSON.stringify(inputUrls || []),
        outputUrls: JSON.stringify([]),
      },
    });

    await imageGenerationQueue.add("generate", {
      jobId: generation.jobId,
      generationId: generation.id,
      inputParams: body,
    });

    return NextResponse.json({ jobId: generation.jobId });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Generation failed to start" }, { status: 500 });
  }
}
