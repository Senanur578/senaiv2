import { prisma } from "../../lib/prisma";
import { generateImages } from "../../lib/vertex";
import { uploadBuffer } from "../../lib/gcs";
import { MANNEQUIN_SET_POSES, GLOBAL_NEGATIVE_PROMPT } from "../../lib/prompts";
import { confirmUsage } from "../../lib/credits";

export async function processMannequinSet(data: any) {
  const { generationId, inputParams } = data;
  const { productName, mannequinId } = inputParams;

  const mannequin = await prisma.mannequin.findUnique({ where: { id: mannequinId } });
  if (!mannequin) {
    throw new Error("Mannequin not found");
  }

  // Same seed for identity consistency
  const seed = Math.floor(Math.random() * 1000000);

  const results = await Promise.allSettled(
    MANNEQUIN_SET_POSES.map(async (pose) => {
      const prompt = pose.build(productName || "product", mannequin);
      
      const buffers = await generateImages({
        prompt: prompt,
        negativePrompt: GLOBAL_NEGATIVE_PROMPT,
        aspectRatio: "3:4",
        seed: seed,
        guidanceScale: 7.5,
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
    throw new Error("All image generations failed in Mannequin Set.");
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
