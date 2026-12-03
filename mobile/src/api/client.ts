import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient, twoFactorClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { saveRead, loadRead } from "./readCache";
import { setShowingSaved } from "./readStatus";

export function getApiBaseUrl(): string {
  // When using tunnel mode or a remote HTTPS API, prefer the configured API URL
  if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes("localhost")) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  }

  // In development / Expo Go, dynamically use Metro host IP so Wi-Fi changes work seamlessly
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri && !hostUri.includes("exp.direct")) {
    const host = hostUri.split(":")[0];
    return `http://${host}:3000`;
  }

  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  }

  // Production fallback for standalone builds
  return "https://api.agrivive.tech";
}

export const authClient = createAuthClient({
  baseURL: getApiBaseUrl(),
  plugins: [
    expoClient({
      scheme: "agrivive",
      storage: SecureStore,
    }),
    emailOTPClient(),
    twoFactorClient(),
  ],
});

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public data?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Slow mobile data needs more than 10 seconds, so reads wait 20.
const API_TIMEOUT_MS = 20_000;
/** Photos are sent after shrinking, but weak signal can still be slow, so uploads wait a full minute. */
export const UPLOAD_TIMEOUT_MS = 60_000;
export const OFFLINE_MESSAGE = "We could not reach Agrivive. Check your internet connection and try again.";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Called when the server says this account is paused or blocked, so the app can show that screen from anywhere. */
let accountClosedHandler: ((message: string) => void) | null = null;
export function setAccountClosedHandler(handler: ((message: string) => void) | null) {
  accountClosedHandler = handler;
}
const accountClosedText = /restore your account|come back in/i;

export function notifyAccountClosed(status: number, message: string) {
  if (status === 403 && accountClosedText.test(message)) accountClosedHandler?.(message);
}

export async function getAuthCookie(): Promise<string> {
  try {
    return (await authClient.getCookie()) ?? "";
  } catch {
    return "";
  }
}

/** Logs a failed load; a paused or blocked account is expected, so it gets a quiet warning instead of a red error. */
export function logApiError(label: string, err: unknown) {
  if (err instanceof ApiError && err.statusCode === 403 && accountClosedText.test(err.message)) {
    console.warn(label, "- account is not open");
    return;
  }
  console.error(label, err);
}

function createRequestController(signal?: AbortSignal | null, timeoutMs = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const cancel = () => controller.abort();

  if (signal?.aborted) cancel();
  else signal?.addEventListener("abort", cancel, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", cancel);
    },
  };
}

async function apiFetchOnce<T>(
  path: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const cookieHeader = await getAuthCookie();

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(cookieHeader ? { cookie: cookieHeader } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const request = createRequestController(options.signal, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: request.signal,
      headers,
    });

    const contentType = response.headers.get("content-type");
    const isJson = contentType && contentType.includes("application/json");
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const errorMessage =
        (isJson && data?.message) ||
        (typeof data === "string" && data) ||
        `Request failed with status ${response.status}`;
      notifyAccountClosed(response.status, String(errorMessage));
      throw new ApiError(response.status, errorMessage, data);
    }

    return data as T;
  } catch (error) {
    if (request.signal.aborted && !options.signal?.aborted) {
      throw new ApiError(408, OFFLINE_MESSAGE);
    }
    // Expo/React Native fetch throws CodedError ("fetch failed: ...") or TypeError on connection failure.
    if (
      error instanceof TypeError ||
      (error instanceof Error && /fetch failed|network request failed|connectexception|econnrefused|timed out/i.test(error.message))
    ) {
      throw new ApiError(0, OFFLINE_MESSAGE);
    }
    throw error;
  } finally {
    request.cleanup();
  }
}

/**
 * Reads are tried twice when the connection drops, because weak signal often works on the second try.
 * If both fail, the last saved answer is shown instead of an error. Writes are never repeated.
 */
export async function apiFetch<T = any>(path: string, options: RequestInit = {}, timeoutMs = API_TIMEOUT_MS): Promise<T> {
  const isRead = !options.method || options.method.toUpperCase() === "GET";
  const keep = (data: T) => {
    if (isRead) {
      setShowingSaved(null);
      void saveRead(path, data);
    }
    return data;
  };
  try {
    return keep(await apiFetchOnce<T>(path, options, timeoutMs));
  } catch (error) {
    const connectionFailed = error instanceof ApiError && (error.statusCode === 408 || error.statusCode === 0);
    if (!isRead || !connectionFailed || options.signal?.aborted) throw error;
    await wait(800);
    try {
      return keep(await apiFetchOnce<T>(path, options, timeoutMs));
    } catch (second) {
      const saved = second instanceof ApiError && (second.statusCode === 408 || second.statusCode === 0) ? await loadRead<T>(path) : null;
      if (!saved) throw second;
      setShowingSaved(saved.savedAt);
      return saved.data;
    }
  }
}
