import { OrderError } from "../order-types";

export type SafeMediaKind = "image" | "video";

export interface SafeMediaResult {
  mediaType: SafeMediaKind;
  contentType: string;
  ext: string;
}

const BLOCKED_EXTENSIONS = new Set([
  "svg", "svgz", "html", "htm", "xhtml", "xml", "xsl", "xslt",
  "js", "mjs", "cjs", "ts", "jsx", "tsx", "php", "py", "rb", "pl",
  "sh", "bash", "zsh", "ps1", "bat", "cmd", "vbs", "wsf",
  "exe", "dll", "com", "msi", "msp", "apk", "aab", "ipa", "jar", "war",
  "zip", "rar", "7z", "tar", "gz", "bz2", "xz", "pdf", "swf",
]);

const BLOCKED_MIME_PREFIXES = [
  "text/",
  "application/javascript",
  "application/ecmascript",
  "application/x-javascript",
  "application/xml",
  "application/xhtml+xml",
  "application/x-msdownload",
  "application/x-dosexec",
  "application/x-executable",
  "application/x-sh",
  "application/x-shellscript",
  "application/x-csh",
  "application/x-python",
  "application/x-php",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/vnd.android.package-archive",
  "application/java-archive",
];

const SAFE_IMAGE_EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jpe: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
};

const SAFE_VIDEO_EXT_MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  mov: "video/quicktime",
  webm: "video/webm",
};

const UNSUPPORTED_VIDEO_EXTS = new Set(["3gp", "3g2", "mkv", "avi", "mpeg", "mpg", "ogv", "flv", "wmv"]);

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);
const AVIF_BRANDS = new Set(["avif", "avis"]);
const MP4_BRANDS = new Set(["isom", "iso2", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "f4v ", "mmp4", "msnv"]);

function normalizeMime(raw?: string): string {
  return (raw || "").split(";")[0]?.trim().toLowerCase() ?? "";
}
function getExtension(fileName?: string): string {
  const clean = (fileName || "").split("?")[0]?.trim().toLowerCase() ?? "";
  const dot = clean.lastIndexOf(".");
  return dot >= 0 && dot < clean.length - 1 ? clean.slice(dot + 1) : "";
}
function isDangerousMagic(buf: Buffer): boolean {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) return true; // MZ (EXE/DLL)
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return true; // ELF
  if (buf.length >= 2 && buf[0] === 0x23 && buf[1] === 0x21) return true; // #! shebang
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)) return true; // ZIP/APK/JAR
  if (buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF") return true;

  // Detect SVG, HTML, XML, or embedded scripts disguised with an image/video extension.
  const head = buf.subarray(0, 512).toString("utf8").replace(/^\uFEFF/, "").trimStart().toLowerCase();
  return (
    head.startsWith("<svg") ||
    head.startsWith("<html") ||
    head.startsWith("<!doctype") ||
    head.startsWith("<?xml") ||
    head.startsWith("<script") ||
    head.includes("<script") ||
    head.includes("<svg")
  );
}

function detectByMagic(buf: Buffer): SafeMediaResult | null {
  if (buf.length < 4) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mediaType: "image", contentType: "image/jpeg", ext: "jpg" };
  }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mediaType: "image", contentType: "image/png", ext: "png" };
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { mediaType: "image", contentType: "image/gif", ext: "gif" };
  }
  if (buf[0] === 0x42 && buf[1] === 0x4d) {
    return { mediaType: "image", contentType: "image/bmp", ext: "bmp" };
  }
  if ((buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0x00) ||
      (buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0x00 && buf[3] === 0x2a)) {
    return { mediaType: "image", contentType: "image/tiff", ext: "tiff" };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF") {
    const fourcc = buf.subarray(8, 12).toString("ascii");
    if (fourcc === "WEBP") return { mediaType: "image", contentType: "image/webp", ext: "webp" };
    if (fourcc === "AVI ") throw new OrderError(422, "Unsupported video format. Upload an MP4, MOV, or WebM video.");
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (HEIC_BRANDS.has(brand)) return { mediaType: "image", contentType: "image/heic", ext: "heic" };
    if (AVIF_BRANDS.has(brand)) return { mediaType: "image", contentType: "image/avif", ext: "avif" };
    if (brand === "qt  ") return { mediaType: "video", contentType: "video/quicktime", ext: "mov" };
    if (brand === "M4V ") return { mediaType: "video", contentType: "video/x-m4v", ext: "m4v" };
    if (brand.startsWith("3gp") || brand.startsWith("3g2")) {
      throw new OrderError(422, "Unsupported video format (3GP). Upload an MP4, MOV, or WebM video.");
    }
    if (MP4_BRANDS.has(brand)) return { mediaType: "video", contentType: "video/mp4", ext: "mp4" };
    return { mediaType: "video", contentType: "video/mp4", ext: "mp4" };
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    const headerSlice = buf.subarray(0, Math.min(buf.length, 64)).toString("latin1").toLowerCase();
    if (headerSlice.includes("webm")) return { mediaType: "video", contentType: "video/webm", ext: "webm" };
    throw new OrderError(422, "Unsupported video format (MKV). Upload an MP4, MOV, or WebM video.");
  }
  if (buf.subarray(0, 4).toString("ascii") === "OggS" ||
      (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && (buf[3] === 0xba || buf[3] === 0xb3)) ||
      buf.subarray(0, 3).toString("ascii") === "FLV" ||
      (buf.length >= 8 && buf[0] === 0x30 && buf[1] === 0x26 && buf[2] === 0xb2 && buf[3] === 0x75)) {
    throw new OrderError(422, "Unsupported video format. Upload an MP4, MOV, or WebM video.");
  }
  return null;
}
export function inspectSafeMedia(params: {
  buffer: Buffer;
  mimeType?: string;
  fileName?: string;
  allowedKinds?: readonly SafeMediaKind[];
}): SafeMediaResult {
  const allowed = params.allowedKinds ?? ["image", "video"];
  const mime = normalizeMime(params.mimeType);
  const ext = getExtension(params.fileName);

  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    throw new OrderError(422, "This file type is blocked for security reasons. Upload a photo or video.");
  }
  if (mime === "image/svg+xml" || BLOCKED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
    throw new OrderError(422, "This file type is blocked for security reasons. Upload a photo or video.");
  }
  if (isDangerousMagic(params.buffer)) {
    throw new OrderError(422, "This file appears unsafe and was rejected. Upload a standard photo or video.");
  }

  if (ext && UNSUPPORTED_VIDEO_EXTS.has(ext)) {
    throw new OrderError(422, "Unsupported video format. Upload an MP4, MOV, or WebM video.");
  }

  let detected = detectByMagic(params.buffer);
  if (!detected) {
    if (ext && SAFE_IMAGE_EXT_MIME[ext]) {
      detected = { mediaType: "image", contentType: SAFE_IMAGE_EXT_MIME[ext]!, ext };
    } else if (ext && SAFE_VIDEO_EXT_MIME[ext]) {
      detected = { mediaType: "video", contentType: SAFE_VIDEO_EXT_MIME[ext]!, ext };
    } else if (mime.startsWith("image/") && mime !== "image/svg+xml") {
      const inferredExt = mime.slice("image/".length).replace(/[^a-z0-9]/g, "") || "jpg";
      detected = { mediaType: "image", contentType: mime, ext: inferredExt };
    } else if (Object.values(SAFE_VIDEO_EXT_MIME).includes(mime)) {
      const inferredExt = mime === "video/quicktime" ? "mov" : mime === "video/x-m4v" ? "m4v" : mime.slice("video/".length);
      detected = { mediaType: "video", contentType: mime, ext: inferredExt };
    } else if (mime.startsWith("video/")) {
      throw new OrderError(422, "Unsupported video format. Upload an MP4, MOV, or WebM video.");
    }
  }

  if (!detected) {
    throw new OrderError(422, "Could not recognize this file as a safe photo or video.");
  }
  if (!allowed.includes(detected.mediaType)) {
    throw new OrderError(422, `Only ${allowed.join(" or ")} files are allowed here.`);
  }
  return detected;
}
