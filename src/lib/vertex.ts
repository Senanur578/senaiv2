import { VertexAI } from "@google-cloud/vertexai";

const projectId = process.env.GCP_PROJECT_ID || "demo-project";
const location = process.env.GCP_LOCATION || "us-central1";

const vertexAi = new VertexAI({ project: projectId, location: location });

export interface GenerateImageOptions {
  prompt: string;
  negativePrompt?: string;
  count?: number;
  aspectRatio?: string;
  seed?: number;
  guidanceScale?: number;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function generateImages(opts: GenerateImageOptions): Promise<Buffer[]> {
  const model = "imagegeneration@006";
  const imagenModel = vertexAi.preview.getGenerativeModel({
    model: model,
  });

  const request = {
    instances: [
      {
        prompt: opts.prompt,
      },
    ],
    parameters: {
      sampleCount: opts.count || 1,
      negativePrompt: opts.negativePrompt || "",
      aspectRatio: opts.aspectRatio || "1:1",
      seed: opts.seed,
      guidanceScale: opts.guidanceScale || 7.5,
      // Vertex AI Imagen 3 param structure can slightly differ, adhering to common docs
    },
  };

  let retries = 0;
  const maxRetries = 3;
  const backoff = [1000, 2000, 4000];

  while (retries <= maxRetries) {
    try {
      // type cast because vertex AI types for image generation are often dynamic
      const response = await (imagenModel as any).predict(request);
      
      const predictions = response.predictions || [];
      if (predictions.length === 0) {
        throw new Error("No predictions returned from Vertex AI.");
      }

      const buffers: Buffer[] = [];
      for (const pred of predictions) {
        if (pred.bytesBase64Encoded) {
          buffers.push(Buffer.from(pred.bytesBase64Encoded, 'base64'));
        }
      }
      return buffers;
    } catch (error) {
      if (retries === maxRetries) {
        throw error;
      }
      console.warn(`Vertex AI api failed. Retrying in ${backoff[retries]}ms...`);
      await sleep(backoff[retries]);
      retries++;
    }
  }
  
  return [];
}
