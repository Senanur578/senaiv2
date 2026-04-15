import { Worker } from "bullmq";
import { prisma } from "../lib/prisma";
import { processQuickSet } from "./processors/quickSet";
import { processMannequinSet } from "./processors/mannequinSet";

const connection = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
};

export const worker = new Worker("image-generation", async (job) => {
  const { jobId, generationId, inputParams } = job.data;
  const { type } = inputParams;

  await prisma.generation.update({
    where: { id: generationId },
    data: { status: "processing" },
  });

  try {
    if (type === "quick_set") {
      await processQuickSet(job.data);
    } else if (type === "mannequin_set") {
      await processMannequinSet(job.data);
    } else {
      throw new Error("Unknown generation type");
    }
  } catch (error: any) {
    console.error("Job Failed", error);
    
    await prisma.generation.update({
      where: { id: generationId },
      data: { status: "failed", errorMsg: error.message },
    });

    const generation = await prisma.generation.findUnique({ where: { id: generationId } });
    if (generation) {
      const { refundCredits } = await import("../lib/credits");
      await refundCredits(generation.userId, generation.creditCost, generationId);
    }
    throw error;
  }
}, { connection, concurrency: 3 });

worker.on('completed', job => {
  console.log(`${job.id} has completed!`);
});

worker.on('failed', (job, err) => {
  console.log(`${job?.id} has failed with ${err.message}`);
});
