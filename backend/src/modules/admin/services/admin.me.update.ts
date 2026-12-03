import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import type { AdminMeUpdateDTO } from "../model/admin.me.update";
import { readAdminSessionMe } from "./admin.me.read";

export async function updateAdminMeProfile(userId: string, dto: AdminMeUpdateDTO) {
  const name = dto.name.trim();
  if (!name) throw new OrderError(400, "Name is required.");

  const phone = dto.phone === undefined ? undefined : dto.phone?.trim() || null;

  await db
    .update(user)
    .set({
      name,
      ...(phone !== undefined ? { phone } : {}),
    })
    .where(eq(user.id, userId));

  return readAdminSessionMe(userId);
}
