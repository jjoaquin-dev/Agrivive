import { OrderError } from "../../../utils/order-types";
import type { SocialMediaItem } from "./integrations.social-media-list";

type GraphError = { error?: { message?: string; code?: number; error_subcode?: number } };

const RATE_LIMIT_CODES = new Set([4, 17, 32, 613, 80002]);
const COOL_DOWN_MS = 60 * 60_000;
let coolDownUntil = 0;

function describe(result: GraphError, status: number) {
  const code = result.error?.code
    ? `code ${result.error.code}${result.error.error_subcode ? `/${result.error.error_subcode}` : ""}`
    : `HTTP ${status}`;
  return [code, result.error?.message?.slice(0, 160)].filter(Boolean).join(": ");
}

async function graph(url: string, token: string, body?: URLSearchParams) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      body,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.error("Instagram Graph API request failed", { message: error instanceof Error ? error.message : "unknown" });
    throw new OrderError(502, "Instagram could not publish this post (could not reach Instagram)");
  }
  const result = (await response.json().catch(() => ({}))) as GraphError & Record<string, unknown>;
  if (!response.ok) {
    console.error("Instagram Graph API call failed", { status: response.status, ...result.error });
    if (result.error?.code && RATE_LIMIT_CODES.has(result.error.code)) coolDownUntil = Date.now() + COOL_DOWN_MS;
    throw new OrderError(502, `Instagram could not publish this post (${describe(result, response.status)})`);
  }
  return result;
}

async function waitUntilReady(host: string, containerId: string, token: string, maxAttempts = 12) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 2_500));
    const result = (await graph(`${host}/${containerId}?fields=status_code`, token)) as { status_code?: string };
    if (result.status_code === "FINISHED") return;
    if (result.status_code === "ERROR" || result.status_code === "EXPIRED") {
      throw new OrderError(502, "Instagram could not publish this post (media was not accepted)");
    }
  }
  throw new OrderError(502, "Instagram could not publish this post (media took too long to process)");
}

export async function publishInstagramMedia(mediaItems: SocialMediaItem[], caption: string) {
  const instagramId = process.env.SOCIAL_INSTAGRAM_USER_ID?.trim();
  const token = process.env.SOCIAL_META_PAGE_ACCESS_TOKEN?.trim();
  const version = process.env.META_GRAPH_API_VERSION?.trim();
  if (!instagramId || !token || !version) throw new OrderError(503, "Instagram publishing is not configured");
  if (Date.now() < coolDownUntil) throw new OrderError(503, "Instagram is busy right now. It will work again in about an hour.");
  if (!mediaItems.length) throw new OrderError(409, "No listing media available for Instagram posting");

  const host = `https://graph.facebook.com/${version}`;
  const items = mediaItems.slice(0, 10);
  let containerId: string | undefined;

  if (items.length === 1) {
    const single = items[0]!;
    const params = single.mediaType === "video"
      ? new URLSearchParams({ media_type: "REELS", video_url: single.url, caption })
      : new URLSearchParams({ image_url: single.url, caption });
    const created = (await graph(`${host}/${instagramId}/media`, token, params)) as { id?: string };
    containerId = created.id;
    if (!containerId) throw new OrderError(502, "Instagram could not publish this post (no media prepared)");
    await waitUntilReady(host, containerId, token, single.mediaType === "video" ? 15 : 8);
  } else {
    const childResults = await Promise.all(
      items.map((item) => {
        const params = item.mediaType === "video"
          ? new URLSearchParams({ media_type: "VIDEO", video_url: item.url, is_carousel_item: "true" })
          : new URLSearchParams({ image_url: item.url, is_carousel_item: "true" });
        return graph(`${host}/${instagramId}/media`, token, params) as Promise<{ id?: string }>;
      }),
    );
    const childIds = childResults.map((res) => res.id).filter((id): id is string => Boolean(id));
    if (childIds.length !== items.length) {
      throw new OrderError(502, "Instagram could not prepare all carousel items");
    }
    const hasVideo = items.some((i) => i.mediaType === "video");
    await Promise.all(childIds.map((id) => waitUntilReady(host, id, token, hasVideo ? 15 : 8)));
    const parent = (await graph(
      `${host}/${instagramId}/media`,
      token,
      new URLSearchParams({ media_type: "CAROUSEL", children: childIds.join(","), caption }),
    )) as { id?: string };
    containerId = parent.id;
    if (!containerId) throw new OrderError(502, "Instagram could not publish carousel container");
    await waitUntilReady(host, containerId, token, 8);
  }

  const published = (await graph(`${host}/${instagramId}/media_publish`, token, new URLSearchParams({ creation_id: containerId }))) as { id?: string };
  if (!published.id) throw new OrderError(502, "Instagram could not publish this post (no post created)");

  const link = (await graph(`${host}/${published.id}?fields=permalink`, token).catch(() => ({}))) as { permalink?: string };
  return { postId: published.id, postUrl: link.permalink ?? null };
}
