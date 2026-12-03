import { eq } from "drizzle-orm";
import { db } from "../../db";
import { system_feature_flags } from "../../db/schema";

export const SUPPORTED_FEATURE_FLAGS = {
  accreditation: {
    key: "accreditation",
    defaultEnabled: false,
    description:
      "Switches Buyer and Seller registration between document review (enabled) and email OTP verification (disabled).",
  },
} as const;

export type FeatureFlagKey = keyof typeof SUPPORTED_FEATURE_FLAGS;

export interface FeatureFlagState {
  key: FeatureFlagKey;
  enabled: boolean;
  description: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

const FLAG_CACHE_TTL_MS = 10_000;
const flagCache = new Map<FeatureFlagKey, { state: FeatureFlagState; cachedAt: number }>();

export function isSupportedFeatureFlag(key: string): key is FeatureFlagKey {
  return Object.prototype.hasOwnProperty.call(SUPPORTED_FEATURE_FLAGS, key);
}

export function forgetFeatureFlag(key?: FeatureFlagKey) {
  if (key) flagCache.delete(key);
  else flagCache.clear();
}

export async function readFeatureFlag(key: FeatureFlagKey): Promise<FeatureFlagState> {
  const now = Date.now();
  const cached = flagCache.get(key);
  if (cached && now - cached.cachedAt <= FLAG_CACHE_TTL_MS) {
    return cached.state;
  }

  const def = SUPPORTED_FEATURE_FLAGS[key];
  const [row] = await db
    .select()
    .from(system_feature_flags)
    .where(eq(system_feature_flags.key, key))
    .limit(1);

  const state: FeatureFlagState = {
    key,
    enabled: row ? Boolean(row.enabled) : def.defaultEnabled,
    description: row?.description ?? def.description,
    updatedBy: row?.updatedBy ?? null,
    updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
  };
  flagCache.set(key, { state, cachedAt: now });
  return state;
}

export async function isFeatureEnabled(key: FeatureFlagKey): Promise<boolean> {
  const flag = await readFeatureFlag(key);
  return flag.enabled;
}

export async function listFeatureFlags(): Promise<FeatureFlagState[]> {
  const keys = Object.keys(SUPPORTED_FEATURE_FLAGS) as FeatureFlagKey[];
  return Promise.all(keys.map((key) => readFeatureFlag(key)));
}
