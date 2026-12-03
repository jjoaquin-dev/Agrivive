import { eq } from "drizzle-orm";
import { auth } from "../../auth";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isFeatureEnabled } from "../../../utils/feature-flags";
import { forgetUserStatus } from "../../../utils/user-status-cache";

export async function verifyAccreditationFallbackOtp(userId: string, otp: string) {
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
    return { activated: true, accountStatus: "active" as const };
  }
  if (account.accountStatus !== "pending_accreditation") {
    throw new OrderError(403, "Your account cannot be activated with an email code.");
  }

  try {
    await auth.api.checkVerificationOTP({
      body: { email: account.email, type: "email-verification", otp: otp.trim() },
    });
  } catch {
    throw new OrderError(400, "The verification code is invalid or expired.");
  }

  await db
    .update(user)
    .set({
      accountStatus: "active",
      isActive: true,
      emailVerified: true,
      statusReason: null,
      updatedAt: new Date(),
    })
    .where(eq(user.id, userId));

  forgetUserStatus(userId);
  return { activated: true, accountStatus: "active" as const };
}
