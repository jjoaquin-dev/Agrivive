import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { fetchSellerMedia, MAX_SELLER_MEDIA, type SellerMediaItem } from "../../../api/sellerMedia";
import { colors, fonts, radii, spacing } from "../../../theme";
import { profileColors } from "../profileTokens";
import { StallInstagramGallery } from "../../stall/components/StallInstagramGallery";

interface Props {
  onManage: () => void;
}

export function ProfileGalleryCard({ onManage }: Props) {
  const [items, setItems] = useState<SellerMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await fetchSellerMedia();
      setItems(res.items);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.title}>Stall Gallery</Text>
          <Text style={styles.sub}>{items.length} of {MAX_SELLER_MEDIA} photos and videos</Text>
        </View>
        <Pressable onPress={onManage} accessibilityRole="button" accessibilityLabel="Manage stall gallery" style={styles.editHit}>
          <Text style={styles.edit}>Manage</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading gallery...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Could not load your stall gallery.</Text>
          <Pressable onPress={() => void load()} accessibilityRole="button" style={styles.retryHit}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <StallInstagramGallery
          items={items}
          emptyText="Add photos and short videos of your stall so buyers know what to look for."
          emptyActionLabel="Add Photos & Videos"
          onEmptyAction={onManage}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radii.sheet, borderWidth: 1, borderColor: profileColors.border, padding: spacing.base, marginBottom: spacing.base },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.sm },
  title: { fontFamily: fonts.heading.bold, fontSize: 17, color: colors.text },
  sub: { fontFamily: fonts.body.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  editHit: { minHeight: 44, minWidth: 56, alignItems: "flex-end", justifyContent: "center" },
  edit: { fontFamily: fonts.body.semiBold, fontSize: 14, color: colors.primary },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.md },
  loadingText: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.textMuted },
  errorBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surfaceMuted, borderRadius: radii.card, padding: spacing.md },
  errorText: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.error },
  retryHit: { minHeight: 44, justifyContent: "center", paddingLeft: spacing.sm },
  retryText: { fontFamily: fonts.body.semiBold, fontSize: 13, color: colors.primary },
});
