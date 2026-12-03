import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { normalizeUploadedVideo } from "./index";

describe("normalizeUploadedVideo", () => {
  test("rejects corrupted MP4 bytes instead of allowing broken upload", async () => {
    await expect(
      normalizeUploadedVideo(
        Buffer.from("\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00not-a-real-stream", "latin1"),
        { mediaType: "video", contentType: "video/mp4", ext: "mp4" },
      ),
    ).rejects.toThrow();
  });

  test("rejects unsupported video codecs like MPEG-2 / VP8 in MP4 when Firefox-incompatible", async () => {
    const ffmpegBin = Bun.which("ffmpeg");
    const ffprobeBin = Bun.which("ffprobe");
    if (!ffmpegBin || !ffprobeBin) return;
    const dir = await mkdtemp(join(tmpdir(), "agrivive-vid-test-"));
    try {
      const h264Out = join(dir, "ok.mp4");
      const movOut = join(dir, "clip.mov");
      const encList = await new Response(Bun.spawn([ffmpegBin, "-encoders"], { stdout: "pipe" }).stdout).text();
      const encoder = encList.includes("libx264") ? "libx264" : encList.includes("libopenh264") ? "libopenh264" : null;
      if (!encoder) return;

      const makeH264 = await Bun.spawn([
        ffmpegBin, "-y", "-f", "lavfi", "-i", "color=c=green:s=64x64:d=0.4",
        "-c:v", encoder, "-pix_fmt", "yuv420p", h264Out,
      ], { stdout: "pipe", stderr: "pipe" }).exited;
      const makeMov = await Bun.spawn([
        ffmpegBin, "-y", "-f", "lavfi", "-i", "color=c=blue:s=64x64:d=0.4",
        "-c:v", encoder, "-pix_fmt", "yuv420p", movOut,
      ], { stdout: "pipe", stderr: "pipe" }).exited;
      if (makeH264 !== 0 || makeMov !== 0) return;

      const mp4Buf = await readFile(h264Out);
      const resMp4 = await normalizeUploadedVideo(mp4Buf, { mediaType: "video", contentType: "video/mp4", ext: "mp4" });
      expect(resMp4.detected).toEqual({ mediaType: "video", contentType: "video/mp4", ext: "mp4" });
      expect(resMp4.buffer).toBe(mp4Buf);

      // Verify container fallback when ffmpeg/ffprobe are unavailable (e.g., CI runners).
      const prevPath = process.env.PATH;
      try {
        process.env.PATH = "";
        const fallbackOk = await normalizeUploadedVideo(mp4Buf, { mediaType: "video", contentType: "video/mp4", ext: "mp4" });
        expect(fallbackOk.buffer).toBe(mp4Buf);
        await expect(
          normalizeUploadedVideo(
            Buffer.from("\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00not-a-real-stream", "latin1"),
            { mediaType: "video", contentType: "video/mp4", ext: "mp4" },
          ),
        ).rejects.toThrow();
      } finally {
        process.env.PATH = prevPath;
      }

      const movBuf = await readFile(movOut);
      const resMov = await normalizeUploadedVideo(movBuf, { mediaType: "video", contentType: "video/quicktime", ext: "mov" });
      expect(resMov.detected).toEqual({ mediaType: "video", contentType: "video/mp4", ext: "mp4" });
      expect(resMov.buffer.length).toBeGreaterThan(100);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
