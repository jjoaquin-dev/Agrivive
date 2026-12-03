import { listFeatureFlags } from "../../../utils/feature-flags";

export async function readAdminFeatures() {
  const features = await listFeatureFlags();
  return { features };
}
