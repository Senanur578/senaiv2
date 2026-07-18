import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ağır/native node paketleri bundle edilmesin (Turbopack dinamik proto/grpc
  // yüklemelerinde takılıyor); runtime'da normal require ile yüklensinler.
  serverExternalPackages: [
    "@google-cloud/tasks",
    "@google-cloud/storage",
    "@google-cloud/vertexai",
    "google-auth-library",
    "sharp",
    "@prisma/client",
    "@prisma/adapter-pg",
    "pg",
    "bcryptjs",
    "jsonwebtoken",
    "iyzipay",
  ],
};

export default nextConfig;
