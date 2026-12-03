import { eq } from "drizzle-orm";
import { auth } from "../../modules/auth";
import { db } from "../../db";
import { user } from "../../db/schema";

export interface LiveSocketIdentity {
  userId: string;
  isBuyerOrSeller: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

/**
 * Resolves the signed-in socket identity for /ws/live, or null for an unauthenticated/restricted visitor.
 * Pending-accreditation buyers/sellers are included so their accreditation status updates live.
 */
export async function readLiveSocketIdentity(headers: Headers): Promise<LiveSocketIdentity | null> {
  try {
    const authSession = await auth.api.getSession({ headers });
    if (!authSession) return null;
    const [account] = await db
      .select({
        id: user.id,
        isActive: user.isActive,
        accountStatus: user.accountStatus,
        roles: user.role,
      })
      .from(user)
      .where(eq(user.id, authSession.user.id))
      .limit(1);
    if (!account) return null;

    const roles = account.roles ?? [];
    const isAdmin = roles.includes("admin");
    const isSuperAdmin = roles.includes("super_admin");
    const isBuyerOrSeller = roles.includes("buyer") || roles.includes("seller");

    if (isAdmin || isSuperAdmin) {
      if (!account.isActive || account.accountStatus !== "active") return null;
      return { userId: account.id, isBuyerOrSeller: false, isAdmin, isSuperAdmin };
    }

    if (!isBuyerOrSeller) return null;
    if (!account.isActive && account.accountStatus !== "pending_accreditation") return null;

    return { userId: account.id, isBuyerOrSeller: true, isAdmin: false, isSuperAdmin: false };
  } catch {
    return null;
  }
}
