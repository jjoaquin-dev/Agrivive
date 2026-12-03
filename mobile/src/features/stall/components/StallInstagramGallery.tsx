import React, { useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { Film, ImageIcon, LayoutGrid, Play, Trash2 } from "lucide-react-native";
import { colors } from "../../../theme";
import { instagramGalleryStyles as styles } from "./StallInstagramGallery.styles";
import { StallMediaLightbox, type LightboxMediaItem } from "./StallMediaLightbox";

export type GalleryFilter = "all" | "image" | "video";

export interface StallGalleryItem extends LightboxMediaItem {
  sizeBytes?: number;
}

interface Props {
  items: StallGalleryItem[];
  editable?: boolean;
  deletingId?: string | null;
  emptyText: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onDelete?: (id: string) => void;
}

export function StallInstagramGallery({
  items,
  editable = false,
  deletingId,
  emptyText,
  emptyActionLabel,
  onEmptyAction,
  onDelete,
}: Props) {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const photoCount = useMemo(() => items.filter((item) => item.mediaType === "image").length, [items]);
  const videoCount = useMemo(() => items.filter((item) => item.mediaType === "video").length, [items]);
  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.mediaType === filter)),
    [filter, items],
  );

  const tabs: { key: GalleryFilter; label: string; count: number; Icon: typeof LayoutGrid }[] = [
    { key: "all", label: "All", count: items.length, Icon: LayoutGrid },
    { key: "image", label: "Photos", count: photoCount, Icon: ImageIcon },
    { key: "video", label: "Videos", count: videoCount, Icon: Film },
  ];

  const handleDelete = (id: string) => {
    setOpenIndex(null);
    onDelete?.(id);
  };

  if (items.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>{emptyText}</Text>
        {emptyActionLabel && onEmptyAction ? (
          <Pressable onPress={onEmptyAction} accessibilityRole="button" style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>{emptyActionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View>
      <View style={styles.tabs}>
        {tabs.map(({ key, label, count, Icon }) => {
          const active = filter === key;
          return (
            <Pressable
              key={key}
              onPress={() => setFilter(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Icon size={15} color={active ? colors.text : colors.textMuted} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visible.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            {filter === "video" ? "No stall videos yet." : "No stall photos yet."}
          </Text>
        </View>
      ) : (
        <View style={styles.gridFrame}>
          {visible.map((item, idx) => {
            const previewUri = item.localUri || item.displayUrl;
            const isVideo = item.mediaType === "video";
            return (
              <View key={item.id} style={styles.cell}>
                <Pressable
                  onPress={() => setOpenIndex(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open stall ${item.mediaType} ${idx + 1}`}
                  style={styles.tile}
                >
                  {!isVideo && previewUri ? (
                    <Image source={{ uri: previewUri, cache: "force-cache" }} style={styles.image} resizeMode="cover" />
                  ) : (
                    <View style={styles.videoTile}>
                      <View style={styles.videoPlayCircle}>
                        <Play size={15} color={colors.white} fill={colors.white} />
                      </View>
                      <Text style={styles.videoLabel}>Video</Text>
                    </View>
                  )}

                  {isVideo && !editable ? (
                    <View style={styles.reelBadge}>
                      <Film size={12} color={colors.white} />
                    </View>
                  ) : null}

                  {filter === "all" && idx === 0 ? (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverText}>Cover</Text>
                    </View>
                  ) : null}

                  {editable && onDelete ? (
                    <Pressable
                      onPress={() => handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove stall ${item.mediaType} ${idx + 1}`}
                      style={styles.removeBtn}
                    >
                      <View style={styles.removeBadge}>
                        {deletingId === item.id ? (
                          <ActivityIndicator size="small" color={colors.white} />
                        ) : (
                          <Trash2 size={13} color={colors.white} />
                        )}
                      </View>
                    </Pressable>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <StallMediaLightbox
        items={visible}
        index={openIndex}
        deletingId={deletingId}
        onClose={() => setOpenIndex(null)}
        onChangeIndex={setOpenIndex}
        onDelete={editable && onDelete ? handleDelete : undefined}
      />
    </View>
  );
}
