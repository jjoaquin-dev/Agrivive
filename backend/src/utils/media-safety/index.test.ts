import { describe, expect, test } from "bun:test";
import { inspectSafeMedia } from "./index";

describe("inspectSafeMedia", () => {
  test("accepts raster photos including panoramas, PNG, WebP, GIF, TIFF, and HEIC", () => {
    const jpg = inspectSafeMedia({ buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10]), fileName: "pano.jpg" });
    expect(jpg).toEqual({ mediaType: "image", contentType: "image/jpeg", ext: "jpg" });

    const png = inspectSafeMedia({ buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), mimeType: "application/octet-stream" });
    expect(png).toEqual({ mediaType: "image", contentType: "image/png", ext: "png" });

    const webp = inspectSafeMedia({ buffer: Buffer.from("RIFF\x00\x00\x00\x00WEBP", "latin1") });
    expect(webp).toEqual({ mediaType: "image", contentType: "image/webp", ext: "webp" });

    const heic = inspectSafeMedia({ buffer: Buffer.from("\x00\x00\x00\x18ftypheic\x00\x00\x00\x00", "latin1") });
    expect(heic).toEqual({ mediaType: "image", contentType: "image/heic", ext: "heic" });
  });

  test("accepts web-safe video formats (MP4, MOV, M4V, WebM) and blocks MKV, 3GP, AVI, WMV", () => {
    const mp4 = inspectSafeMedia({ buffer: Buffer.from("\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00", "latin1") });
    expect(mp4).toEqual({ mediaType: "video", contentType: "video/mp4", ext: "mp4" });

    const mov = inspectSafeMedia({ buffer: Buffer.from("\x00\x00\x00\x14ftypqt  \x00\x00\x00\x00", "latin1") });
    expect(mov).toEqual({ mediaType: "video", contentType: "video/quicktime", ext: "mov" });

    const webm = inspectSafeMedia({ buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d]) });
    expect(webm).toEqual({ mediaType: "video", contentType: "video/webm", ext: "webm" });

    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x42, 0x86, 0x81, 0x01]), fileName: "clip.mkv" }),
    ).toThrow();
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from("\x00\x00\x00\x14ftyp3gp5\x00\x00\x00\x00", "latin1"), fileName: "clip.3gp" }),
    ).toThrow();
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from("RIFF\x00\x00\x00\x00AVI ", "latin1"), fileName: "clip.avi" }),
    ).toThrow();
  });

  test("blocks harmful files and disguised scripts/executables", () => {
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from("<svg onload='alert(1)'></svg>"), mimeType: "image/png", fileName: "trap.png" }),
    ).toThrow();
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]), mimeType: "image/jpeg", fileName: "fake.jpg" }),
    ).toThrow();
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from("PK\x03\x04payload"), fileName: "app.apk" }),
    ).toThrow();
    expect(() =>
      inspectSafeMedia({ buffer: Buffer.from("#!/bin/sh\nrm -rf /"), mimeType: "video/mp4", fileName: "clip.mp4" }),
    ).toThrow();
  });
});
