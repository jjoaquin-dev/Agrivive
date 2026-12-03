import React from "react";
import { ActivityIndicator, Image, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewProps } from "react-native-webview";
import { ChevronLeft, ChevronRight, Play, Trash2, Video, X } from "lucide-react-native";
import { colors, spacing } from "../../../theme";
import { lightboxStyles as styles } from "./StallMediaLightbox.styles";

const VideoWebView = WebView as unknown as React.ComponentType<WebViewProps>;

export interface LightboxMediaItem {
  id: string;
  mediaType: "image" | "video";
  contentType: string;
  displayUrl: string | null;
  localUri?: string;
}

interface Props {
  items: LightboxMediaItem[];
  index: number | null;
  deletingId?: string | null;
  kindLabel?: string;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
  onDelete?: (id: string) => void;
}

function buildVideoHtml(url: string, contentType: string): string {
  const safeUrl = JSON.stringify(url);
  const safeType = JSON.stringify(contentType || "video/mp4");
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1" />
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  video { width: 100%; height: 100%; max-height: 100vh; object-fit: contain; background: #000; }
  #loader { position: absolute; color: #fff; font-family: sans-serif; font-size: 13px; background: rgba(0,0,0,0.6); padding: 8px 14px; border-radius: 999px; pointer-events: none; }
</style>
</head>
<body>
  <div id="loader">Loading video...</div>
  <video id="player" controls autoplay playsinline preload="auto"></video>
  <script>
    var v = document.getElementById("player");
    var l = document.getElementById("loader");
    var hide = function () { if (l) l.style.display = "none"; };
    v.addEventListener("loadeddata", hide);
    v.addEventListener("canplay", hide);
    v.addEventListener("playing", hide);
    v.addEventListener("waiting", function () { if (l) { l.textContent = "Loading video..."; l.style.display = "block"; } });
    v.addEventListener("error", function () { if (l) { l.textContent = "Could not play this video."; l.style.display = "block"; } });
    var s = document.createElement("source");
    s.src = ${safeUrl};
    s.type = ${safeType};
    v.appendChild(s);
    v.src = ${safeUrl};
  </script>
</body>
</html>`;
}

export function StallMediaLightbox({
  items,
  index,
  deletingId,
  kindLabel = "Stall",
  onClose,
  onChangeIndex,
  onDelete,
}: Props) {
  const insets = useSafeAreaInsets();
  const visible = index !== null && items.length > 0;
  const safeIndex = index !== null && index >= 0 && index < items.length ? index : 0;
  const current = visible ? items[safeIndex] : null;
  const uri = current ? (current.mediaType === "video" ? current.displayUrl || current.localUri : current.localUri || current.displayUrl) : null;

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, spacing.md) }]}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close viewer" style={styles.iconBtn}>
            <X size={20} color={colors.white} />
          </Pressable>
          <View style={styles.counterWrap}>
            <Text style={styles.counterText}>{safeIndex + 1} of {items.length}</Text>
            <Text style={styles.kindText}>{current?.mediaType === "video" ? `${kindLabel} Video` : `${kindLabel} Photo`}</Text>
          </View>
          {onDelete && current ? (
            <Pressable
              onPress={() => onDelete(current.id)}
              disabled={deletingId === current.id}
              accessibilityRole="button"
              accessibilityLabel="Delete media"
              style={styles.iconBtn}
            >
              {deletingId === current.id ? <ActivityIndicator size="small" color={colors.white} /> : <Trash2 size={18} color={colors.white} />}
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>

        <View style={styles.stage}>
          {current?.mediaType === "video" ? (
            uri ? (
              <View style={styles.videoBox}>
                <VideoWebView
                  key={`${current.id}:${uri}`}
                  source={{ html: buildVideoHtml(uri, current.contentType) }}
                  originWhitelist={["*"]}
                  allowsInlineMediaPlayback
                  allowsFullscreenVideo
                  mediaPlaybackRequiresUserAction={false}
                  style={styles.webview}
                />
              </View>
            ) : (
              <View style={styles.missingBox}>
                <Video size={32} color={colors.white} />
                <Text style={styles.missingText}>Video preview unavailable right now.</Text>
              </View>
            )
          ) : uri ? (
            <Image source={{ uri, cache: "force-cache" }} style={styles.image} resizeMode="contain" accessibilityLabel={`${kindLabel} photo ${safeIndex + 1}`} />
          ) : (
            <View style={styles.missingBox}>
              <Text style={styles.missingText}>Photo preview unavailable right now.</Text>
            </View>
          )}

          {items.length > 1 ? (
            <>
              <Pressable
                onPress={() => onChangeIndex((safeIndex - 1 + items.length) % items.length)}
                accessibilityRole="button"
                accessibilityLabel="Previous media"
                style={[styles.navBtn, styles.navLeft]}
              >
                <ChevronLeft size={22} color={colors.white} />
              </Pressable>
              <Pressable
                onPress={() => onChangeIndex((safeIndex + 1) % items.length)}
                accessibilityRole="button"
                accessibilityLabel="Next media"
                style={[styles.navBtn, styles.navRight]}
              >
                <ChevronRight size={22} color={colors.white} />
              </Pressable>
            </>
          ) : null}
        </View>

        {items.length > 1 ? (
          <View style={[styles.strip, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            {items.map((item, idx) => {
              const thumbUri = item.localUri || item.displayUrl;
              const active = idx === safeIndex;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onChangeIndex(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.mediaType} ${idx + 1}`}
                  style={[styles.thumb, active && styles.thumbActive]}
                >
                  {item.mediaType === "image" && thumbUri ? (
                    <Image source={{ uri: thumbUri, cache: "force-cache" }} style={styles.thumbImg} resizeMode="cover" />
                  ) : (
                    <Play size={16} color={colors.white} fill={colors.white} />
                  )}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ height: Math.max(insets.bottom, spacing.md) }} />
        )}
      </View>
    </Modal>
  );
}
