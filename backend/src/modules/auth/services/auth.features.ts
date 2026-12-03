import { isFeatureEnabled } from "../../../utils/feature-flags";

export async function readPublicAuthFeatures() {
  const accreditation = await isFeatureEnabled("accreditation");
  return {
    accreditation,
    registrationMode: accreditation ? ("accreditation" as const) : ("otp" as const),
  };
}
