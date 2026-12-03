import { db } from "../../../db";
import { system_feature_flags } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  forgetFeatureFlag,
  isSupportedFeatureFlag,
  readFeatureFlag,
  SUPPORTED_FEATURE_FLAGS,
} from "../../../utils/feature-flags";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function toggleSystemFeatureFlag(
  actorId: string,
  key: string,
  enabled: boolean,
  headers?: Headers,
) {
  if (!isSupportedFeatureFlag(key)) {
    throw new OrderError(404, `Unknown feature flag: ${key}.`);
  }

  const before = await readFeatureFlag(key);
  const def = SUPPORTED_FEATURE_FLAGS[key];
  const now = new Date();
  const meta = readRequestMeta(headers);

  await db.transaction(async (tx) => {
    await tx
      .insert(system_feature_flags)
      .values({
        key,
        enabled,
        description: def.description,
        updatedBy: actorId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: system_feature_flags.key,
        set: {
          enabled,
          updatedBy: actorId,
          updatedAt: now,
        },
      });

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "feature_flag.toggle",
      targetType: "feature_flag",
      targetId: key,
      metadata: {
        previousEnabled: before.enabled,
        enabled,
      },
      ...meta,
    });
  });

  forgetFeatureFlag(key);
  const updated = await readFeatureFlag(key);
  return { feature: updated };
}
