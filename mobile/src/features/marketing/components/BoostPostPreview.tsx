import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Globe, MoreHorizontal, Play } from "lucide-react-native";
import { colors, fonts, radii, spacing } from "../../../theme";
import { surface } from "../../../theme/surface";
import type { ListingMediaItem } from "../../inventory/types";
import { StallMediaLightbox, type LightboxMediaItem } from "../../stall/components/StallMediaLightbox";
import { PlatformBadge, platformName, type Platform } from "./PlatformBadge";

interface Props {
  name: string;
  imageUrl: string | null;
  media?: ListingMediaItem[];
  price: number;
  quantity?: number | null;
  unit?: string | null;
}

const destinations: { platform: Platform; account: string }[] = [
  { platform: "facebook", account: "Agrivive Page" },
  { platform: "instagram", account: "Agrivive Account" },
];

function availability(quantity?: number | null, unit?: string | null) {
  if (!quantity || quantity <= 0) return null;
  return `${quantity} ${unit ?? "left"} available`;
}

/** Shows the product facts and photos/videos the post is built from. */
export function BoostPostPreview({ name, imageUrl, media, price, quantity, unit }: Props) {
  const [platform, setPlatform] = useState<Platform>("facebook");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const stock = availability(quantity, unit);
  const mediaList: LightboxMediaItem[] = (media ?? []).filter((m) => Boolean(m.displayUrl));
  const galleryItems: LightboxMediaItem[] = mediaList.length > 0
    ? mediaList
    : imageUrl
      ? [{ id: "legacy", mediaType: "image", contentType: "image/jpeg", displayUrl: imageUrl }]
      : [];

  return (
    <View>
      <Text style={styles.label}>Where it will be posted</Text>
      <View style={styles.tabs}>
        {destinations.map((item) => {
          const active = item.platform === platform;
          return (
            <Pressable key={item.platform} onPress={() => setPlatform(item.platform)} accessibilityRole="tab"
              accessibilityState={{ selected: active }} style={[styles.tab, active && styles.tabActive]}>
              <PlatformBadge platform={item.platform} size={28} />
              <View style={styles.tabCopy}>
                <Text style={styles.tabName}>{platformName[item.platform]}</Text>
                <Text style={styles.tabAccount} numberOfLines={1}>{item.account}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.head}>
          <View style={styles.avatar}><Text style={styles.avatarText}>A</Text></View>
          <View style={styles.headCopy}>
            <Text style={styles.account}>Agrivive</Text>
            <View style={styles.meta}><Text style={styles.metaText}>Just now ·</Text><Globe size={12} color={colors.textMuted} /></View>
          </View>
          <MoreHorizontal size={20} color={colors.textMuted} />
        </View>
        <Text style={styles.name}>{name}</Text>

        {galleryItems.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={galleryItems.length > 1 ? styles.mediaStrip : undefined}>
            {galleryItems.map((item, idx) => (
              <Pressable key={item.id} onPress={() => setOpenIndex(idx)} accessibilityRole="button" accessibilityLabel={`Preview ${item.mediaType} ${idx + 1}`}
                style={[styles.photo, platform === "instagram" && styles.square, galleryItems.length > 1 && styles.multiSlide]}>
                {item.mediaType === "image" && item.displayUrl ? (
                  <Image source={{ uri: item.displayUrl, cache: "force-cache" }} style={styles.slideImg} resizeMode="cover" />
                ) : (
                  <View style={styles.videoTile}>
                    <View style={styles.playCircle}><Play size={20} color={colors.white} fill={colors.white} /></View>
                    <Text style={styles.videoText}>Tap to preview video</Text>
                  </View>
                )}
                {galleryItems.length > 1 ? (
                  <View style={styles.countBadge}><Text style={styles.countText}>{idx + 1} / {galleryItems.length}</Text></View>
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.photo, styles.square]} />
        )}

        <View style={styles.body}>
          {stock ? <Text style={styles.stock}>{stock}</Text> : null}
          <Text style={styles.price}>₱{price.toFixed(2)}</Text>
          <Text style={styles.note}>
            {platform === "facebook" ? "We write a short message and add a link to your product page." : "We write a short caption and add your product page address."}
          </Text>
        </View>
      </View>

      <StallMediaLightbox items={galleryItems} index={openIndex} kindLabel="Post" onClose={() => setOpenIndex(null)} onChangeIndex={setOpenIndex} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.body.semiBold, fontSize: 13, color: colors.textMuted, marginBottom: spacing.sm },
  tabs: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 56, padding: spacing.sm, borderRadius: radii.card, borderWidth: 1.5, borderColor: "#F3F1EC", backgroundColor: colors.white },
  tabActive: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
  tabCopy: { flex: 1 },
  tabName: { fontFamily: fonts.body.semiBold, fontSize: 14, color: colors.text },
  tabAccount: { fontFamily: fonts.body.regular, fontSize: 11, color: colors.textMuted },
  card: { backgroundColor: colors.white, borderRadius: radii.card, borderWidth: 1, borderColor: "#F3F1EC", padding: spacing.md, ...surface.shadow },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.sm },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.heading.bold, fontSize: 18, color: colors.white },
  headCopy: { flex: 1 },
  account: { fontFamily: fonts.body.semiBold, fontSize: 15, color: colors.text },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontFamily: fonts.body.regular, fontSize: 12, color: colors.textMuted },
  name: { fontFamily: fonts.heading.semiBold, fontSize: 16, color: colors.text, marginBottom: spacing.sm },
  mediaStrip: { gap: spacing.sm },
  photo: { width: "100%", aspectRatio: 1.6, borderRadius: radii.input, backgroundColor: colors.surfaceMuted, overflow: "hidden", position: "relative" },
  multiSlide: { width: 250 },
  square: { aspectRatio: 1 },
  slideImg: { width: "100%", height: "100%" },
  videoTile: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#141D18", gap: 8 },
  playCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255, 255, 255, 0.24)", alignItems: "center", justifyContent: "center" },
  videoText: { fontFamily: fonts.body.semiBold, fontSize: 13, color: colors.white },
  countBadge: { position: "absolute", right: 8, bottom: 8, backgroundColor: "rgba(20, 35, 26, 0.78)", borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 3 },
  countText: { fontFamily: fonts.body.semiBold, fontSize: 11, color: colors.white },
  body: { marginTop: spacing.sm },
  stock: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.textMuted },
  price: { fontFamily: fonts.heading.bold, fontSize: 22, color: colors.primary, marginTop: 2 },
  note: { fontFamily: fonts.body.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: spacing.sm },
});
