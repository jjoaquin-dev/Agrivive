"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Film } from "lucide-react";

function normalizedVideoMime(contentType?: string): string | undefined {
  const raw = (contentType || "").split(";")[0]?.trim().toLowerCase();
  if (!raw) return undefined;
  if (raw === "video/quicktime" || raw === "video/x-m4v") return "video/mp4";
  return raw;
}

export function GalleryVideoPlayer({
  url,
  contentType,
  label,
  className,
}: {
  url: string;
  contentType?: string;
  label: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const mime = normalizedVideoMime(contentType);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-3 bg-neutral-900 px-6 text-center text-white">
        <span className="flex size-12 items-center justify-center rounded-full bg-white/10">
          <Film className="size-6 text-white" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold">Video preview is unavailable in this browser</p>
          <p className="text-xs text-white/75">Open the video file directly in a new tab to play it.</p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-neutral-900 hover:bg-neutral-100"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          <span>Open video</span>
        </a>
      </div>
    );
  }

  return (
    <video
      key={url}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onError={() => setFailed(true)}
      className={className}
    >
      {mime ? <source src={url} type={mime} /> : null}
      {mime && mime !== "video/mp4" ? <source src={url} type="video/mp4" /> : null}
      <source src={url} onError={() => setFailed(true)} />
    </video>
  );
}
