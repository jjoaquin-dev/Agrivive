import React from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Play, Trash2 } from "lucide-react-native";
import { colors } from "../../../theme";
import { productMediaStyles as styles } from "./ProductMediaField.styles";

export interface MediaTileItem {
  key: string;
  id?: string;
  objectKey?: string;
  mediaType: "image" | "video";
  contentType: string;
  sizeBytes: number;
  previewUri: string | null;
  localUri?: string;
}

export const ProductMediaTile: React.FC<{
  tile: MediaTileItem;
  index: number;
  total: number;
  busy: boolean;
  onPress: () => void;
  onRemove: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
}> = ({ tile, index, total, busy, onPress, onRemove, onMoveLeft, onMoveRight }) => (
  <View style={styles.tile}>
    <Pressable onPress={onPress} style={styles.tileTap} accessibilityRole="button" accessibilityLabel={`View listing ${tile.mediaType} ${index + 1}`}>
      {tile.mediaType === "image" && tile.previewUri ? (
        <Image source={{ uri: tile.previewUri, cache: "force-cache" }} style={styles.image} resizeMode="cover" accessibilityLabel={`Listing photo ${index + 1}`} />
      ) : (
        <View style={styles.videoTile}>
          <View style={styles.videoPlayCircle}><Play size={14} color={colors.white} fill={colors.white} /></View>
          <Text style={styles.videoLabel}>Video {index + 1}</Text>
        </View>
      )}
    </Pressable>
    {index === 0 ? <View style={styles.coverBadge}><Text style={styles.coverText}>Cover</Text></View> : null}
    <Pressable onPress={onRemove} disabled={busy} accessibilityRole="button" accessibilityLabel={`Remove media ${index + 1}`} style={styles.removeBtn}>
      <View style={styles.removeBadge}>
        {busy ? <ActivityIndicator size="small" color={colors.white} /> : <Trash2 size={14} color={colors.white} />}
      </View>
    </Pressable>
    {total > 1 ? (
      <View style={styles.reorderRow}>
        {index > 0 ? (
          <Pressable hitSlop={8} onPress={onMoveLeft} accessibilityRole="button" accessibilityLabel={`Move media ${index + 1} left`} style={styles.reorderBtn}>
            <ChevronLeft size={14} color={colors.text} />
          </Pressable>
        ) : null}
        {index < total - 1 ? (
          <Pressable hitSlop={8} onPress={onMoveRight} accessibilityRole="button" accessibilityLabel={`Move media ${index + 1} right`} style={styles.reorderBtn}>
            <ChevronRight size={14} color={colors.text} />
          </Pressable>
        ) : null}
      </View>
    ) : null}
  </View>
);
