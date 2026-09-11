import "server-only";
import { S3Client } from "@aws-sdk/client-s3";
import { normalizeLiaraEndpoint } from "@/lib/storage-config";

export const s3 = new S3Client({
  region: "default",
  endpoint: normalizeLiaraEndpoint(process.env.LIARA_ENDPOINT),
  credentials: {
    accessKeyId: process.env.LIARA_ACCESS_KEY ?? "",
    secretAccessKey: process.env.LIARA_SECRET_KEY ?? "",
  },
  forcePathStyle: true,
});
