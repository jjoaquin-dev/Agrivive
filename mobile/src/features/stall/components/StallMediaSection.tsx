import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, Plus } from "lucide-react-native";
import {
  deleteSellerMedia,
  fetchSellerMedia,
  MAX_SELLER_MEDIA,
  type PickedSellerMedia,
  uploadSellerMedia,
} from "../../../api/sellerMedia";
import { formatUploadButtonLabel, isUploadAbortError } from "../../../api/uploadMediaFile";
import { colors } from "../../../theme";
import { StallInstagramGallery, type StallGalleryItem } from "./StallInstagramGallery";
import { stallMediaStyles as styles } from "./StallMediaSection.styles";

interface StallMediaSectionProps {
  required?: boolean;
  error?: string;
  onCountChange?: (count: number) => void;
}

export function StallMediaSection({ required = false, error, onCountChange }: StallMediaSectionProps) {
  const [items, setItems] = useState<StallGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  useEffect(() => () => uploadAbortRef.current?.abort(), []);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setLocalError(null);
    try {
      const res = await fetchSellerMedia();
      setItems(res.items);
    } catch (err: any) {
      setLocalError(err?.message || "Could not load your stall photos and videos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  useEffect(() => {
    if (!loading) onCountChangeRef.current?.(items.length);
  }, [items.length, loading]);

  const uploadAssets = async (assets: PickedSellerMedia[]) => {
    const remaining = MAX_SELLER_MEDIA - items.length;
    if (remaining <= 0) return;
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploading(true);
    setUploadPercent(0);
    setLocalError(null);
    try {
      for (const asset of assets.slice(0, remaining)) {
        setUploadPercent(0);
        const res = await uploadSellerMedia(asset, {
          signal: controller.signal,
          onProgress: setUploadPercent,
        });
        setItems((prev) => [...prev, { ...res.item, localUri: asset.uri }]);
      }
      if (assets.length > remaining) {
        setLocalError(`Only the first ${remaining} file(s) were added. Maximum is ${MAX_SELLER_MEDIA}.`);
      }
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
    if (uploading || items.length >= MAX_SELLER_MEDIA) return;
    setLocalError(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setLocalError("Allow camera access in Settings to take stall photos.");
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!picked.canceled && picked.assets?.[0]) await uploadAssets([picked.assets[0]]);
  };

  const handlePickMedia = async () => {
    if (uploading || items.length >= MAX_SELLER_MEDIA) return;
    setLocalError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setLocalError("Allow photo and video access in Settings to add stall media.");
      return;
    }
    const remaining = MAX_SELLER_MEDIA - items.length;
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.85,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
    });
    if (!picked.canceled && picked.assets?.length) await uploadAssets(picked.assets);
  };

  const handleRemove = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setLocalError(null);
    try {
      await deleteSellerMedia(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      setLocalError(err?.message || "Could not remove this file.");
    } finally {
      setDeletingId(null);
    }
  };

  const limitReached = items.length >= MAX_SELLER_MEDIA;
  const disabled = uploading || limitReached || loading;
  const displayError = error || localError;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Stall Photos & Videos{required ? " (Required)" : ""}</Text>
        <Text style={styles.counter}>{items.length} of {MAX_SELLER_MEDIA}</Text>
      </View>
      <Text style={styles.hint}>Tap any photo or video to view it full screen. Upload up to {MAX_SELLER_MEDIA} files combined.</Text>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading stall media...</Text>
        </View>
      ) : (
        <StallInstagramGallery
          items={items}
          editable
          deletingId={deletingId}
          emptyText="No stall photos or videos yet. Add at least 1 photo or video so buyers can recognize your stall."
          onDelete={(id) => void handleRemove(id)}
        />
      )}

      <View style={styles.buttonRow}>
        <Pressable
          onPress={() => void handleTakePhoto()}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Take stall photo"
          style={({ pressed }) => [styles.actionBtn, disabled && styles.actionBtnDisabled, pressed && !disabled && styles.actionBtnPressed]}
        >
          <Camera size={16} color={disabled ? colors.textMuted : colors.primary} />
          <Text style={[styles.actionBtnText, disabled && styles.actionBtnTextDisabled]}>Take Photo</Text>
        </Pressable>
        <Pressable
          onPress={() => void handlePickMedia()}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Add stall photos or videos"
          style={({ pressed }) => [styles.actionBtn, disabled && styles.actionBtnDisabled, pressed && !disabled && styles.actionBtnPressed]}
        >
          {uploading ? <ActivityIndicator size="small" color={colors.primary} /> : <Plus size={16} color={disabled ? colors.textMuted : colors.primary} />}
          <Text style={[styles.actionBtnText, disabled && styles.actionBtnTextDisabled]}>
            {formatUploadButtonLabel(uploading, uploadPercent, limitReached, MAX_SELLER_MEDIA)}
          </Text>
        </Pressable>
      </View>

      {uploading ? (
        <Pressable onPress={() => uploadAbortRef.current?.abort()} accessibilityRole="button" style={styles.retryBtn}>
          <Text style={styles.retryText}>Cancel upload</Text>
        </Pressable>
      ) : null}

      {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}
      {localError && !loading ? (
        <Pressable onPress={() => void loadMedia()} accessibilityRole="button" style={styles.retryBtn}>
          <Text style={styles.retryText}>Reload stall media</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
