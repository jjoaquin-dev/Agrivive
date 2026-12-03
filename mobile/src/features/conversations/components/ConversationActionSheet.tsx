import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Archive, ArchiveRestore, ExternalLink, Flag, ShieldBan, X } from "lucide-react-native";
import { SlideModal } from "../../../components/SlideModal";
import { colors, fonts, radii, spacing } from "../../../theme";

interface ConversationActionSheetProps {
  visible: boolean;
  onClose: () => void;
  buyerName: string;
  detailsLabel?: string;
  onOpenDetails?: () => void;
  archived?: boolean;
  onToggleArchive?: () => void;
  blocked?: boolean;
  onToggleBlock?: () => void;
  onReport?: () => void;
}

export function ConversationActionSheet({
  visible,
  onClose,
  buyerName,
  detailsLabel,
  onOpenDetails,
  archived,
  onToggleArchive,
  blocked,
  onToggleBlock,
  onReport,
}: ConversationActionSheetProps) {
  const run = (fn?: () => void) => {
    onClose();
    fn?.();
  };

  return (
    <SlideModal visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close chat actions">
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>{buyerName}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.closeBtn}>
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.list}>
            {onOpenDetails && detailsLabel ? (
              <Pressable onPress={() => run(onOpenDetails)} accessibilityRole="button" style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <ExternalLink size={20} color={colors.primary} />
                <Text style={styles.itemText}>{detailsLabel}</Text>
              </Pressable>
            ) : null}

            {onToggleArchive ? (
              <Pressable onPress={() => run(onToggleArchive)} accessibilityRole="button" style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                {archived ? <ArchiveRestore size={20} color={colors.text} /> : <Archive size={20} color={colors.text} />}
                <Text style={styles.itemText}>{archived ? "Move out of Archived" : "Archive chat"}</Text>
              </Pressable>
            ) : null}

            {onToggleBlock ? (
              <Pressable onPress={() => run(onToggleBlock)} accessibilityRole="button" style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <ShieldBan size={20} color={blocked ? colors.text : colors.error} />
                <Text style={[styles.itemText, !blocked && styles.dangerText]}>
                  {blocked ? "Unblock buyer" : "Block buyer"}
                </Text>
              </Pressable>
            ) : null}

            {onReport ? (
              <Pressable onPress={() => run(onReport)} accessibilityRole="button" style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <Flag size={20} color={colors.error} />
                <Text style={[styles.itemText, styles.dangerText]}>Report buyer</Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </SlideModal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { flex: 1, fontFamily: fonts.heading.bold, fontSize: 17, color: colors.text },
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  list: { marginTop: spacing.xs },
  item: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.card,
  },
  pressed: { backgroundColor: colors.background },
  itemText: { fontFamily: fonts.body.medium, fontSize: 15, color: colors.text },
  dangerText: { color: colors.error },
});
