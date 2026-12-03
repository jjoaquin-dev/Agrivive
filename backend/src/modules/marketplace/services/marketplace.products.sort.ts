import { and, asc, desc, eq, or, sql, type SQL } from "drizzle-orm";
import { sellers_product } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import type { marketplaceVisibilityScoreSql } from "../../../utils/visibility-score";

export type MarketplaceSortBy = "recommended" | "lowest_price" | "newest" | "nearest";
export type MarketplaceCursor = { evaluatedAt: Date; score: number | null; publishedAt: Date; id: string };
export type SortCursor = {
  sortBy: Exclude<MarketplaceSortBy, "recommended">;
  keyVal: number | string | null;
  publishedAt: Date;
  id: string;
};

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function encodeCursor(value: MarketplaceCursor) {
  return Buffer.from(JSON.stringify({
    evaluatedAt: value.evaluatedAt.toISOString(),
    score: value.score,
    publishedAt: value.publishedAt.toISOString(),
    id: value.id,
  })).toString("base64url");
}

export function decodeCursor(cursor: string): MarketplaceCursor {
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as {
      evaluatedAt?: string; score?: number | null; publishedAt?: string; id?: string;
    };
    const evaluatedAt = value.evaluatedAt ? new Date(value.evaluatedAt) : null;
    const publishedAt = value.publishedAt ? new Date(value.publishedAt) : null;
    if (!evaluatedAt || !publishedAt || Number.isNaN(evaluatedAt.getTime()) ||
      Number.isNaN(publishedAt.getTime()) || evaluatedAt.getTime() > Date.now() + 60_000 ||
      evaluatedAt.getTime() < Date.now() - 60 * 60_000 ||
      !value.id || !uuidRegex.test(value.id) ||
      (value.score !== null && (typeof value.score !== "number" || value.score < 0 || value.score > 1))) throw new Error();
    return { evaluatedAt, publishedAt, score: value.score ?? null, id: value.id };
  } catch {
    throw new OrderError(400, "Invalid marketplace cursor");
  }
}

export function cursorCondition(scoreSql: ReturnType<typeof marketplaceVisibilityScoreSql>, cursor: MarketplaceCursor) {
  const dateOrder = or(
    sql`${sellers_product.publishedAt} < ${cursor.publishedAt}`,
    and(eq(sellers_product.publishedAt, cursor.publishedAt), sql`${sellers_product.id} < ${cursor.id}`),
  );
  if (cursor.score === null) return sql`(${scoreSql} is null and ${dateOrder})`;
  return or(
    sql`${scoreSql} < ${cursor.score}`,
    sql`${scoreSql} is null`,
    and(sql`${scoreSql} = ${cursor.score}`, dateOrder),
  )!;
}

export function encodeSortCursor(value: SortCursor) {
  return Buffer.from(JSON.stringify({
    sortBy: value.sortBy,
    keyVal: value.keyVal,
    publishedAt: value.publishedAt.toISOString(),
    id: value.id,
  })).toString("base64url");
}

export function decodeSortCursor(cursor: string, expectedSort: Exclude<MarketplaceSortBy, "recommended">): SortCursor {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as {
      sortBy?: string; keyVal?: number | string | null; publishedAt?: string; id?: string;
    };
    const publishedAt = parsed.publishedAt ? new Date(parsed.publishedAt) : null;
    if (
      parsed.sortBy !== expectedSort || !publishedAt || Number.isNaN(publishedAt.getTime()) ||
      !parsed.id || !uuidRegex.test(parsed.id)
    ) throw new Error();
    return { sortBy: expectedSort, keyVal: parsed.keyVal ?? null, publishedAt, id: parsed.id };
  } catch {
    throw new OrderError(400, "Invalid marketplace cursor");
  }
}

export function sortCursorCondition(
  cursor: SortCursor,
  distanceSql: ReturnType<typeof sql<number>> | null,
): SQL | undefined {
  const dateOrder = or(
    sql`${sellers_product.publishedAt} < ${cursor.publishedAt}`,
    and(eq(sellers_product.publishedAt, cursor.publishedAt), sql`${sellers_product.id} < ${cursor.id}`),
  );
  if (cursor.sortBy === "newest") return dateOrder;
  if (cursor.sortBy === "lowest_price") {
    const price = String(cursor.keyVal ?? "0");
    return or(
      sql`${sellers_product.productPrice} > ${price}::numeric`,
      and(sql`${sellers_product.productPrice} = ${price}::numeric`, dateOrder),
    );
  }
  if (cursor.sortBy === "nearest" && distanceSql) {
    if (cursor.keyVal === null) return sql`(${distanceSql} is null and ${dateOrder})`;
    const dist = Number(cursor.keyVal);
    return or(
      sql`${distanceSql} > ${dist}`,
      sql`${distanceSql} is null`,
      and(sql`${distanceSql} = ${dist}`, dateOrder),
    );
  }
  return undefined;
}

export function sortOrderBy(
  sortBy: Exclude<MarketplaceSortBy, "recommended">,
  distanceSql: ReturnType<typeof sql<number>> | null,
) {
  if (sortBy === "lowest_price") {
    return [asc(sellers_product.productPrice), desc(sellers_product.publishedAt), desc(sellers_product.id)];
  }
  if (sortBy === "nearest" && distanceSql) {
    return [sql`${distanceSql} asc nulls last`, desc(sellers_product.publishedAt), desc(sellers_product.id)];
  }
  return [desc(sellers_product.publishedAt), desc(sellers_product.id)];
}
