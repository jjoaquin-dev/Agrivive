import { OrderError } from "../../../utils/order-types";
import type { SocialMediaItem } from "./integrations.social-media-list";

type FacebookGraphResult = {
  id?: string;
  post_id?: string;
  error?: { message?: string; type?: string; code?: number; error_subcode?: number };
};

async function fbPost(url: string, token: string, params: Record<string, string>): Promise<FacebookGraphResult> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(45_000),
    });
  } catch (error) {
    const cause = error instanceof Error && "cause" in error ? (error.cause as { code?: string; message?: string }) : undefined;
    console.error("Facebook Graph API request failed", { name: error instanceof Error ? error.name : "unknown", causeCode: cause?.code });
    throw new OrderError(502, `Facebook could not publish this post (could not reach Facebook${cause?.code ? `: ${cause.code}` : ""})`);
  }
  const result = (await response.json().catch(() => ({}))) as FacebookGraphResult;
  if (!response.ok || (!result.post_id && !result.id)) {
    console.error("Facebook Graph API publish failed", { status: response.status, ...result.error });
    const detail = [
      result.error?.code ? `code ${result.error.code}${result.error.error_subcode ? `/${result.error.error_subcode}` : ""}` : `HTTP ${response.status}`,
      result.error?.message?.slice(0, 160),
    ].filter(Boolean).join(": ");
    throw new OrderError(502, `Facebook could not publish this post (${detail})`);
  }
  return result;
}

export async function publishFacebookPageMedia(mediaItems: SocialMediaItem[], caption: string) {
  const pageId = process.env.SOCIAL_FACEBOOK_PAGE_ID?.trim();
  const token = process.env.SOCIAL_META_PAGE_ACCESS_TOKEN?.trim();
  const version = process.env.META_GRAPH_API_VERSION?.trim();
  if (!pageId || !token || !version) throw new OrderError(503, "Facebook publishing is not configured");
  if (!mediaItems.length) throw new OrderError(409, "No listing media available for Facebook posting");

  const base = `https://graph.facebook.com/${version}/${pageId}`;
  const photos = mediaItems.filter((m) => m.mediaType === "image");
  const videos = mediaItems.filter((m) => m.mediaType === "video");

  let primaryId: string | undefined;

  if (photos.length === 1) {
    const res = await fbPost(`${base}/photos`, token, {
      url: photos[0]!.url,
      message: caption,
      caption,
      published: "true",
    });
    primaryId = res.post_id ?? res.id;
  } else if (photos.length > 1) {
    const staged = await Promise.all(
      photos.map((photo) => fbPost(`${base}/photos`, token, { url: photo.url, published: "false" })),
    );
    const attached = staged.flatMap((res) => (res.id ? [{ media_fbid: res.id }] : []));
    const feedRes = await fbPost(`${base}/feed`, token, {
      message: caption,
      attached_media: JSON.stringify(attached),
    });
    primaryId = feedRes.post_id ?? feedRes.id;
  }

  if (videos.length > 0) {
    const videoBase = `https://graph-video.facebook.com/${version}/${pageId}/videos`;
    for (const [index, video] of videos.entries()) {
      const videoRes = await fbPost(videoBase, token, {
        file_url: video.url,
        description: photos.length > 0 && index === 0 ? `Video showcase · ${caption}` : caption,
      });
      if (!primaryId) primaryId = videoRes.post_id ?? videoRes.id;
    }
  }

  if (!primaryId) throw new OrderError(502, "Facebook could not publish this post");
  return { postId: primaryId, postUrl: `https://www.facebook.com/${primaryId}` };
}
