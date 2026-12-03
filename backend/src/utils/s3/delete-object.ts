import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getS3Client } from "./index";

export async function deleteFromS3(key: string): Promise<void> {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  if (!bucket || !key) return;

  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}
