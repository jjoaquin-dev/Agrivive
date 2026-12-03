import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, Plus } from "lucide-react-native";
import { formatUploadButtonLabel, isUploadAbortError } from "../../../api/uploadMediaFile";
import { colors } from "../../../theme";
import { StallMediaLightbox } from "../../stall/components/StallMediaLightbox";
import { deleteProductMedia, MAX_LISTING_MEDIA, reorderProductMedia, stageProductMedia, uploadProductMedia, type PickedListingMedia } from "../api/product-media";
import type { ListingMediaItem, StagedListingMediaItem } from "../types";
import { productMediaStyles as styles } from "./ProductMediaField.styles";
import { ProductMediaTile, type MediaTileItem } from "./ProductMediaTile";

interface ProductMediaFieldProps {
  mode: "create" | "edit";
  productId?: string;
  initialMedia?: ListingMediaItem[];
  legacyImageUrl?: string | null;
  onStagedMediaChange?: (items: StagedListingMediaItem[]) => void;
  error?: string;
}

function toTiles(initialMedia?: ListingMediaItem[]): MediaTileItem[] {
  return (initialMedia ?? []).map((item) => ({
    key: item.id,
    id: item.id,
    mediaType: item.mediaType,
    contentType: item.contentType,
    sizeBytes: item.sizeBytes,
    previewUri: item.displayUrl,
  }));
}

export const ProductMediaField: React.FC<ProductMediaFieldProps> = ({
  mode, productId, initialMedia, legacyImageUrl, onStagedMediaChange, error,
}) => {
  const [items, setItems] = useState<MediaTileItem[]>(() => toTiles(initialMedia));
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => uploadAbortRef.current?.abort(), []);

  const syncStaged = (next: MediaTileItem[]) => {
    onStagedMediaChange?.(
      next.flatMap((tile) =>
        tile.objectKey
          ? [{ objectKey: tile.objectKey, mediaType: tile.mediaType, contentType: tile.contentType, sizeBytes: tile.sizeBytes, displayUrl: tile.previewUri }]
          : [],
      ),
    );
  };

  const uploadAssets = async (assets: PickedListingMedia[]) => {
    const remaining = MAX_LISTING_MEDIA - items.length;
    if (remaining <= 0) return;
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploading(true);
    setUploadPercent(0);
    setLocalError(null);
    let nextItems = [...items];
    try {
      for (const asset of assets.slice(0, remaining)) {
        setUploadPercent(0);
        const opts = { signal: controller.signal, onProgress: setUploadPercent };
        if (mode === "edit" && productId) {
          const res = await uploadProductMedia(productId, asset, opts);
          nextItems = [...nextItems, { key: res.item.id, id: res.item.id, mediaType: res.item.mediaType, contentType: res.item.contentType, sizeBytes: res.item.sizeBytes, previewUri: asset.uri || res.item.displayUrl, localUri: asset.uri }];
          setItems(nextItems);
        } else {
          const staged = await stageProductMedia(asset, opts);
          nextItems = [...nextItems, { key: staged.objectKey, objectKey: staged.objectKey, mediaType: staged.mediaType, contentType: staged.contentType, sizeBytes: staged.sizeBytes, previewUri: asset.uri || staged.displayUrl || null, localUri: asset.uri }];
          setItems(nextItems);
          syncStaged(nextItems);
        }
      }
      if (assets.length > remaining) setLocalError(`Only the first ${remaining} file(s) were added. Maximum is ${MAX_LISTING_MEDIA}.`);
    } catch (err: any) {
      if (!controller.signal.aborted && !isUploadAbortError(err)) {
        setLocalError(err?.message || "Could not upload one of the selected files.");
      }
    } finally {
      uploadAbortRef.current = null;
      setUploadPercent(null);
      setUploading(false);
    }
  };

  const handleTakePhoto = async () => {
    if (uploading || items.length >= MAX_LISTING_MEDIA) return;
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== "granted") { Alert.alert("Permission Required", "Camera permission is required to take produce photos."); return; }
    const picked = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!picked.canceled && picked.assets?.[0]) await uploadAssets([picked.assets[0]]);
  };

  const handlePickLibrary = async () => {
    if (uploading || items.length >= MAX_LISTING_MEDIA) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setLocalError("Allow photo and video access in Settings to add listing media."); return; }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      selectionLimit: MAX_LISTING_MEDIA - items.length,
      quality: 0.8,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
    });
    if (!picked.canceled && picked.assets?.length) await uploadAssets(picked.assets);
  };

  const handleRemove = async (tile: MediaTileItem) => {
    if (busyKey) return;
    setOpenIndex(null);
    if (mode === "edit" && productId && tile.id) {
      setBusyKey(tile.key);
      setLocalError(null);
      try { await deleteProductMedia(productId, tile.id); setItems((prev) => prev.filter((item) => item.key !== tile.key)); }
      catch (err: any) { setLocalError(err?.message || "Could not remove this file."); }
      finally { setBusyKey(null); }
      return;
    }
    const next = items.filter((item) => item.key !== tile.key);
    setItems(next);
    syncStaged(next);
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length || busyKey) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved!);
    setItems(next);
    if (mode === "create") { syncStaged(next); return; }
    if (mode === "edit" && productId && next.every((t) => Boolean(t.id))) {
      setBusyKey(moved!.key);
      try { await reorderProductMedia(productId, next.map((t) => t.id!)); }
      catch (err: any) { setLocalError(err?.message || "Could not save new media order."); }
      finally { setBusyKey(null); }
    }
  };

  const limitReached = items.length >= MAX_LISTING_MEDIA;
  const displayError = error || localError;
  const lightboxItems = items.map((t) => ({ id: t.key, mediaType: t.mediaType, contentType: t.contentType, displayUrl: t.previewUri, localUri: t.localUri }));

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Photos & Videos</Text>
        <Text style={styles.counter}>{items.length} of {MAX_LISTING_MEDIA}</Text>
      </View>
      <Text style={styles.hint}>Add up to {MAX_LISTING_MEDIA} photos and short videos combined. Tap any tile to preview.</Text>

      {items.length === 0 && legacyImageUrl ? (
        <View style={styles.grid}>
          <View style={styles.tile}>
            <Image source={{ uri: legacyImageUrl, cache: "force-cache" }} style={styles.image} resizeMode="cover" />
            <View style={styles.coverBadge}><Text style={styles.coverText}>Cover</Text></View>
          </View>
        </View>
      ) : null}

      {items.length > 0 ? (
        <View style={styles.grid}>
          {items.map((tile, idx) => (
            <ProductMediaTile key={tile.key} tile={tile} index={idx} total={items.length} busy={busyKey === tile.key} onPress={() => setOpenIndex(idx)} onRemove={() => void handleRemove(tile)} onMoveLeft={() => void handleMove(idx, -1)} onMoveRight={() => void handleMove(idx, 1)} />
          ))}
        </View>
      ) : null}

      <View style={styles.buttonRow}>
        <Pressable onPress={() => void handleTakePhoto()} disabled={uploading || limitReached} accessibilityRole="button" accessibilityLabel="Take produce photo" style={[styles.actionBtn, (uploading || limitReached) && styles.actionBtnDisabled]}>
          <Camera size={16} color={limitReached ? colors.textMuted : colors.primary} />
          <Text style={[styles.actionBtnText, limitReached && styles.actionBtnTextDisabled]}>Take Photo</Text>
        </Pressable>
        <Pressable onPress={() => void handlePickLibrary()} disabled={uploading || limitReached} accessibilityRole="button" accessibilityLabel="Add photos or videos from library" style={[styles.actionBtn, (uploading || limitReached) && styles.actionBtnDisabled]}>
          {uploading ? <ActivityIndicator size="small" color={colors.primary} /> : <Plus size={16} color={limitReached ? colors.textMuted : colors.primary} />}
          <Text style={[styles.actionBtnText, limitReached && styles.actionBtnTextDisabled]}>
            {formatUploadButtonLabel(uploading, uploadPercent, limitReached, MAX_LISTING_MEDIA)}
          </Text>
        </Pressable>
      </View>

      {uploading ? (
        <Pressable onPress={() => uploadAbortRef.current?.abort()} accessibilityRole="button" style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancel upload</Text>
        </Pressable>
      ) : null}
      {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}

      <StallMediaLightbox items={lightboxItems} index={openIndex} kindLabel="Listing" onClose={() => setOpenIndex(null)} onChangeIndex={setOpenIndex} onDelete={(key) => { const found = items.find((item) => item.key === key); if (found) void handleRemove(found); }} />
    </View>
  );
};
