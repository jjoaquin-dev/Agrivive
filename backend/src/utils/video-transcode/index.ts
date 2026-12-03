import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SafeMediaResult } from "../media-safety";
import { OrderError } from "../order-types";

type ProbeOutput = { streams?: { codec_type?: string; codec_name?: string; pix_fmt?: string }[] };
const WEBM_VIDEO = new Set(["vp8", "vp9", "av1"]);
const WEBM_AUDIO = new Set(["opus", "vorbis"]);
const MP4_AUDIO = new Set(["aac", "mp3"]);

async function runTool(cmd: string[], timeoutMs = 45_000) {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    try {
      proc.kill();
    } catch {
      // Ignore kill failures on already-exited processes
    }
  }, timeoutMs);
  try {
    const [exitCode, stdout] = await Promise.all([
      proc.exited,
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
    ]);
    return { exitCode: timedOut ? -1 : exitCode, stdout };
  } finally {
    clearTimeout(timer);
  }
}

function isBrowserSafeMp4Video(probe: ProbeOutput) {
  const video = probe.streams?.find((s) => s.codec_type === "video");
  return Boolean(video && video.codec_name === "h264" && video.pix_fmt === "yuv420p");
}

function isAlreadyBrowserPlayable(probe: ProbeOutput, ext: string): SafeMediaResult | null {
  const video = probe.streams?.find((s) => s.codec_type === "video");
  if (!video) return null;
  const audio = probe.streams?.find((s) => s.codec_type === "audio");
  if (ext === "webm") {
    const okAudio = !audio || WEBM_AUDIO.has(audio.codec_name ?? "");
    return WEBM_VIDEO.has(video.codec_name ?? "") && okAudio ? { mediaType: "video", contentType: "video/webm", ext: "webm" } : null;
  }
  if (ext === "mp4" && isBrowserSafeMp4Video(probe) && (!audio || MP4_AUDIO.has(audio.codec_name ?? ""))) {
    return { mediaType: "video", contentType: "video/mp4", ext: "mp4" };
  }
  return null;
}

async function detectH264EncoderArgs(ffmpegBin: string): Promise<string[] | null> {
  const { stdout } = await runTool([ffmpegBin, "-encoders"]);
  if (stdout.includes("libx264")) {
    return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-profile:v", "baseline", "-level", "4.0"];
  }
  if (stdout.includes("libopenh264")) {
    return ["-c:v", "libopenh264", "-b:v", "1500k", "-maxrate", "2500k", "-bufsize", "3000k"];
  }
  return null;
}

function hasValidMp4Boxes(buf: Buffer): boolean {
  if (buf.length < 24) return false;
  let offset = 0;
  let hasFtyp = false;
  let hasMoov = false;
  while (offset < buf.length) {
    if (offset + 8 > buf.length) return false;
    const size32 = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    let boxSize = size32;
    if (size32 === 0) {
      boxSize = buf.length - offset;
    } else if (size32 === 1) {
      if (offset + 16 > buf.length) return false;
      const size64 = Number(buf.readBigUInt64BE(offset + 8));
      if (!Number.isSafeInteger(size64) || size64 < 16) return false;
      boxSize = size64;
    } else if (size32 < 8) {
      return false;
    }
    if (offset + boxSize > buf.length) return false;
    if (type === "ftyp") hasFtyp = true;
    if (type === "moov") hasMoov = true;
    offset += boxSize;
  }
  return hasFtyp && hasMoov;
}

function hasValidWebmHeader(buf: Buffer): boolean {
  if (buf.length < 32) return false;
  if (buf[0] !== 0x1a || buf[1] !== 0x45 || buf[2] !== 0xdf || buf[3] !== 0xa3) return false;
  const head = buf.subarray(0, Math.min(buf.length, 64)).toString("latin1").toLowerCase();
  return head.includes("webm") && buf.includes(Buffer.from([0x18, 0x53, 0x80, 0x67]));
}

/** Verifies video streams and rejects unsupported codecs/containers unless safely convertible to H.264 MP4 or WebM. */
export async function normalizeUploadedVideo(
  buffer: Buffer,
  detected: SafeMediaResult,
): Promise<{ buffer: Buffer; detected: SafeMediaResult }> {
  if (detected.mediaType !== "video") return { buffer, detected };
  const ffprobeBin = Bun.which("ffprobe");
  const ffmpegBin = Bun.which("ffmpeg");
  if (!ffprobeBin || !ffmpegBin) {
    if (detected.ext === "mp4" && hasValidMp4Boxes(buffer)) return { buffer, detected };
    if (detected.ext === "webm" && hasValidWebmHeader(buffer)) return { buffer, detected };
    throw new OrderError(422, "Unsupported or corrupted video file. Upload a valid MP4 or WebM video.");
  }

  let dir = "";
  try {
    dir = await mkdtemp(join(tmpdir(), "agrivive-vid-"));
    const inputPath = join(dir, `input.${detected.ext || "mp4"}`);
    const outputPath = join(dir, "output.mp4");
    await writeFile(inputPath, buffer);

    const probed = await runTool([ffprobeBin, "-v", "quiet", "-print_format", "json", "-show_streams", inputPath]);
    if (probed.exitCode !== 0) {
      throw new OrderError(422, "Unsupported or corrupted video file. Upload a valid MP4, MOV, or WebM video.");
    }
    const parsed = JSON.parse(probed.stdout) as ProbeOutput;
    if (!parsed.streams?.some((s) => s.codec_type === "video")) {
      throw new OrderError(422, "This file has no playable video track. Upload an MP4, MOV, or WebM video.");
    }

    const nativePlayable = isAlreadyBrowserPlayable(parsed, detected.ext);
    if (nativePlayable) return { buffer, detected: nativePlayable };

    if ((detected.ext === "mov" || detected.ext === "m4v") && isBrowserSafeMp4Video(parsed)) {
      const remuxed = await runTool([
        ffmpegBin, "-nostdin", "-loglevel", "error", "-y", "-i", inputPath, "-map", "0:v:0", "-map", "0:a?",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", outputPath,
      ]);
      if (remuxed.exitCode === 0) {
        const out = await readFile(outputPath);
        if (out.length > 0) return { buffer: out, detected: { mediaType: "video", contentType: "video/mp4", ext: "mp4" } };
      }
    }

    const encoderArgs = await detectH264EncoderArgs(ffmpegBin);
    if (!encoderArgs) {
      throw new OrderError(422, "Unsupported video format or codec. Upload a standard H.264 MP4 or WebM video.");
    }

    const transcoded = await runTool([
      ffmpegBin, "-nostdin", "-loglevel", "error", "-y", "-i", inputPath, "-map", "0:v:0", "-map", "0:a?",
      "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
      ...encoderArgs, "-pix_fmt", "yuv420p", "-movflags", "+faststart",
      "-c:a", "aac", "-b:a", "128k", outputPath,
    ], 90_000);
    if (transcoded.exitCode !== 0) {
      throw new OrderError(422, "Unsupported video codec. Upload a standard MP4 (H.264) or WebM video.");
    }

    const outBuffer = await readFile(outputPath);
    if (!outBuffer.length) throw new OrderError(422, "Unsupported video format. Upload an MP4 (H.264) or WebM video.");
    return { buffer: outBuffer, detected: { mediaType: "video", contentType: "video/mp4", ext: "mp4" } };
  } catch (error) {
    if (error instanceof OrderError) throw error;
    throw new OrderError(422, "Unsupported or corrupted video format. Upload an MP4, MOV, or WebM video.");
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
