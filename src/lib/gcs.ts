import { Storage } from "@google-cloud/storage";

const storage = new Storage({
  projectId: process.env.GCP_PROJECT_ID,
});

const bucketName = process.env.GCS_BUCKET_NAME || "product-studio-bucket";

export async function uploadBuffer(buffer: Buffer, path: string, contentType: string = "image/png"): Promise<string> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(path);

  await file.save(buffer, {
    contentType,
    resumable: false,
  });

  return `https://storage.googleapis.com/${bucketName}/${path}`;
}

export async function getSignedUploadUrl(path: string, contentType: string = "image/png"): Promise<{ uploadUrl: string; publicUrl: string }> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(path);

  const [uploadUrl] = await file.getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes
    contentType,
  });

  const publicUrl = `https://storage.googleapis.com/${bucketName}/${path}`;

  return { uploadUrl, publicUrl };
}
