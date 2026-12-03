import { File, UploadTask, UploadType } from "expo-file-system";
import {
  ApiError, apiFetch, getApiBaseUrl, getAuthCookie, notifyAccountClosed, OFFLINE_MESSAGE, UPLOAD_TIMEOUT_MS,
} from "./client";
import {
  MAX_MEDIA_IMAGE_BYTES, MAX_MEDIA_VIDEO_BYTES, prepareMediaUpload, type PickedUploadMedia,
} from "./prepareMediaUpload";

export { MAX_MEDIA_IMAGE_BYTES, MAX_MEDIA_VIDEO_BYTES, type PickedUploadMedia };

const STALL_TIMEOUT_MS = 60_000;
const SERVER_PROCESSING_TIMEOUT_MS = 90_000;
const VIDEO_MAX_UPLOAD_MS = 300_000;

export interface UploadMediaOptions {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

function parseUploadBody(body: string, headers: Record<string, string>) {
  const contentType = headers["content-type"] || headers["Content-Type"] || "";
  const trimmed = body.trim();
  if (contentType.includes("application/json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try { return JSON.parse(trimmed); } catch { return body; }
  }
  return body;
}

export function isUploadAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function formatUploadButtonLabel(uploading: boolean, percent: number | null, limitReached: boolean, maxCount: number): string {
  if (uploading) return percent !== null && percent >= 100 ? "Saving..." : `Uploading ${percent ?? 0}%`;
  return limitReached ? `Max ${maxCount} reached` : "Gallery / Video";
}

async function runUploadTask(params: {
  file: File;
  url: string;
  httpMethod: "POST" | "PUT";
  uploadType: UploadType;
  headers: Record<string, string>;
  mimeType?: string;
  fieldName?: string;
  maxTimeoutMs: number;
  doneStallMs: number;
  options?: UploadMediaOptions;
}) {
  const controller = new AbortController();
  let externalAborted = false;
  let timedOut = false;
  let lastBytes = -1;
  let stallTimer: ReturnType<typeof setTimeout> | undefined;

  const abortTimedOut = () => {
    if (externalAborted || timedOut) return;
    timedOut = true;
    controller.abort();
  };
  const resetStall = (ms: number) => {
    if (stallTimer) clearTimeout(stallTimer);
    stallTimer = setTimeout(abortTimedOut, ms);
  };
  const onAbort = () => { externalAborted = true; controller.abort(); };
  if (params.options?.signal?.aborted) {
    const err = new Error("The operation was aborted.");
    err.name = "AbortError";
    throw err;
  }
  params.options?.signal?.addEventListener("abort", onAbort, { once: true });
  const overallTimer = setTimeout(abortTimedOut, params.maxTimeoutMs);
  resetStall(STALL_TIMEOUT_MS);

  try {
    const task = new UploadTask(params.file, params.url, {
      httpMethod: params.httpMethod,
      uploadType: params.uploadType,
      fieldName: params.fieldName,
      mimeType: params.mimeType,
      headers: params.headers,
      signal: controller.signal,
      onProgress: ({ bytesSent, totalBytes }) => {
        if (bytesSent > lastBytes) {
          lastBytes = bytesSent;
          resetStall(totalBytes > 0 && bytesSent >= totalBytes ? params.doneStallMs : STALL_TIMEOUT_MS);
        }
        if (totalBytes > 0) params.options?.onProgress?.(Math.min(100, Math.round((bytesSent / totalBytes) * 100)));
      },
    });
    const result = await task.uploadAsync();
    if (result.status < 200 || result.status >= 300) {
      const data = parseUploadBody(result.body, result.headers);
      const message =
        (typeof data === "object" && data && "message" in data && String((data as any).message)) ||
        (typeof data === "string" && data) ||
        `Upload failed with status ${result.status}`;
      notifyAccountClosed(result.status, message);
      throw new ApiError(result.status, message, data);
    }
    return parseUploadBody(result.body, result.headers);
  } catch (error) {
    if (externalAborted || isUploadAbortError(error)) {
      if (timedOut) throw new ApiError(408, "Upload timed out. Check your internet connection or try a smaller video.");
      throw error;
    }
    if (error instanceof ApiError) throw error;
    if (error instanceof TypeError || (error instanceof Error && /network|connect|timeout|timed out|socket|broken pipe|eof/i.test(error.message))) {
      throw new ApiError(0, OFFLINE_MESSAGE);
    }
    throw error;
  } finally {
    clearTimeout(overallTimer);
    if (stallTimer) clearTimeout(stallTimer);
    params.options?.signal?.removeEventListener("abort", onAbort);
  }
}

export async function uploadMediaFile<T>(
  path: string,
  asset: PickedUploadMedia,
  prefix: "stall" | "produce",
  options?: UploadMediaOptions,
): Promise<T> {
  const { isVideo, finalUri, finalType, finalName, wasConvertedToJpeg } = await prepareMediaUpload(asset, prefix);
  const maxTimeoutMs = isVideo ? VIDEO_MAX_UPLOAD_MS : UPLOAD_TIMEOUT_MS;

  if (!finalUri.startsWith("file://")) {
    const form = new FormData();
    const response = await fetch(finalUri);
    form.append("file", await response.blob(), finalName);
    return apiFetch<T>(path, { method: "POST", body: form, signal: options?.signal }, maxTimeoutMs);
  }

  const file = new File(finalUri);
  if (!file.exists) throw new Error("Could not read the selected file. Please choose it again.");
  const actualSize = file.size > 0 ? file.size : (!wasConvertedToJpeg && typeof asset.fileSize === "number" ? asset.fileSize : 0);
  if (isVideo && actualSize > MAX_MEDIA_VIDEO_BYTES) throw new Error("Videos must be 50 MB or smaller.");
  if (!isVideo && actualSize > MAX_MEDIA_IMAGE_BYTES) throw new Error("Photos must be 15 MB or smaller.");

  try {
    const presign = await apiFetch<{ uploadUrl: string; objectKey: string; headers: Record<string, string> }>(
      `${path}/presign`,
      { method: "POST", body: JSON.stringify({ contentType: finalType, fileName: finalName, sizeBytes: actualSize }), signal: options?.signal },
    );
    await runUploadTask({
      file,
      url: presign.uploadUrl,
      httpMethod: "PUT",
      uploadType: UploadType.BINARY_CONTENT,
      headers: presign.headers,
      maxTimeoutMs,
      doneStallMs: STALL_TIMEOUT_MS,
      options,
    });
    options?.onProgress?.(100);
    return await apiFetch<T>(
      `${path}/complete`,
      { method: "POST", body: JSON.stringify({ objectKey: presign.objectKey, contentType: finalType }), signal: options?.signal },
      SERVER_PROCESSING_TIMEOUT_MS,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || (error.statusCode !== 404 && error.statusCode !== 405)) throw error;
    const cookieHeader = await getAuthCookie();
    return (await runUploadTask({
      file,
      url: `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`,
      httpMethod: "POST",
      uploadType: UploadType.MULTIPART,
      fieldName: "file",
      mimeType: finalType,
      headers: { Accept: "application/json", ...(cookieHeader ? { cookie: cookieHeader } : {}) },
      maxTimeoutMs,
      doneStallMs: SERVER_PROCESSING_TIMEOUT_MS,
      options,
    })) as T;
  }
}
