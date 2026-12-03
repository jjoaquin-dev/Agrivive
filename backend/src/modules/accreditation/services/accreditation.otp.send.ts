import { eq } from "drizzle-orm";
import { auth } from "../../auth";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isFeatureEnabled } from "../../../utils/feature-flags";

export async function sendAccreditationFallbackOtp(userId: string) {
  if (await isFeatureEnabled("accreditation")) {
    throw new OrderError(409, "Document accreditation is active. Upload your ID documents instead.");
  }

  const [account] = await db
    .select({ id: user.id, email: user.email, accountStatus: user.accountStatus })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!account) throw new OrderError(404, "Account not found.");
  if (account.accountStatus === "active") {
    return { alreadyActive: true, email: account.email };
  }
  if (account.accountStatus !== "pending_accreditation") {
    throw new OrderError(403, "Your account cannot be activated with an email code.");
  }

  try {
    await auth.api.sendVerificationOTP({
      body: { email: account.email, type: "email-verification" },
    });
  } catch {
    throw new OrderError(502, "Could not send the verification code.");
  }

  return { sent: true, email: account.email };
}
