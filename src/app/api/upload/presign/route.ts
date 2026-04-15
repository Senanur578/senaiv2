import { NextResponse } from "next/server";
import { getSignedUploadUrl } from "@/lib/gcs";
import { getServerSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const userId = getServerSession(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { filename, contentType } = await req.json();
    if (!filename) {
      return NextResponse.json({ error: "Filename required" }, { status: 400 });
    }

    const path = `uploads/${userId}/${Date.now()}-${filename}`;
    const urls = await getSignedUploadUrl(path, contentType || "image/png");

    return NextResponse.json(urls);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to get presigned URL" }, { status: 500 });
  }
}
