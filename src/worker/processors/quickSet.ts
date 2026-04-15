import { prisma } from "../../lib/prisma";
import { generateImages } from "../../lib/vertex";
import { uploadBuffer } from "../../lib/gcs";
import { QUICK_SET_POSES, GLOBAL_NEGATIVE_PROMPT } from "../../lib/prompts";
import { confirmUsage } from "../../lib/credits";

export async function processQuickSet(data: any) {
  const { generationId, inputParams } = data;
  const { productName, quality } = inputParams;

  const results = await Promise.allSettled(
    QUICK_SET_POSES.map(async (pose) => {
      const prompt = pose.build(productName || "product");
      
      const buffers = await generateImages({
        prompt: prompt,
        negativePrompt: GLOBAL_NEGATIVE_PROMPT,
        aspectRatio: "1:1",
        guidanceScale: 7.5,
        // Assuming quality logic is built into additional prompts or config
      });

      if (buffers && buffers.length > 0) {
        const path = `generations/${generationId}/${Date.now()}-${pose.name}.png`;
        const publicUrl = await uploadBuffer(buffers[0], path);
        return publicUrl;
      }
      throw new Error("No image generated");
    })
  );

  const outputUrls: string[] = [];
  results.forEach((res) => {
    if (res.status === "fulfilled") {
      outputUrls.push(res.value);
    }
  });

  if (outputUrls.length === 0) {
    throw new Error("All image generations failed in Quick Set.");
  }

  await prisma.generation.update({
    where: { id: generationId },
    data: { 
      status: "completed",
      outputUrls: JSON.stringify(outputUrls),
      completedAt: new Date()
    },
  });

  const generation = await prisma.generation.findUnique({ where: { id: generationId } });
  if (generation) {
    await confirmUsage(generation.userId, generation.creditCost, generationId);
  }
}
