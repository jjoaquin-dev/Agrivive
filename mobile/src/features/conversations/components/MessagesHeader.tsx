import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowUpDown, Search, X } from "lucide-react-native";
import { colors, fonts, radii, spacing } from "../../../theme";

interface MessagesHeaderProps {
  unreadCount: number;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  onOpenSort: () => void;
  hasCustomSort: boolean;
  onMarkAllRead: () => void;
  isMarkingAllRead?: boolean;
}

export function MessagesHeader({
  unreadCount,
  searchQuery,
  onChangeSearchQuery,
  onOpenSort,
  hasCustomSort,
  onMarkAllRead,
  isMarkingAllRead,
}: MessagesHeaderProps) {
  const subtitle = unreadCount > 0 ? `${unreadCount} unread` : "All caught up";

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <View style={styles.titleColumn}>
          <Text style={styles.title}>Messages</Text>
          <View style={styles.subtitleRow}>
            <Text style={styles.subtitle}>{subtitle}</Text>
            {unreadCount > 0 ? (
              <>
                <Text style={styles.dotSeparator}>·</Text>
                <Pressable
                  onPress={onMarkAllRead}
                  disabled={isMarkingAllRead}
                  accessibilityRole="button"
                  accessibilityLabel="Mark all conversations as read"
                  hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                >
                  <Text style={styles.markReadText}>
                    {isMarkingAllRead ? "Marking..." : "Mark all read"}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <Pressable
          onPress={onOpenSort}
          accessibilityRole="button"
          accessibilityLabel="Sort chats"
          style={({ pressed }) => [styles.sortButton, hasCustomSort && styles.sortButtonActive, pressed && styles.pressed]}
        >
          <ArrowUpDown size={18} color={hasCustomSort ? colors.primaryPressed : colors.text} />
          {hasCustomSort ? <View style={styles.sortDot} /> : null}
        </Pressable>
      </View>

      <View style={styles.searchBar}>
        <Search size={17} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={onChangeSearchQuery}
          placeholder="Search buyer, produce, or message"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search conversations"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchQuery ? (
          <Pressable
            onPress={() => onChangeSearchQuery("")}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.clearBtn}
          >
            <X size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleColumn: { flex: 1 },
  title: {
    fontFamily: fonts.heading.bold,
    fontSize: 26,
    lineHeight: 32,
    color: colors.text,
  },
  subtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  subtitle: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    color: colors.textMuted,
  },
  dotSeparator: {
    marginHorizontal: 8,
    color: colors.textMuted,
    fontSize: 13,
  },
  markReadText: {
    fontFamily: fonts.body.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
  sortButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortButtonActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  pressed: { opacity: 0.75 },
  sortDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: "#E5E2DA",
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    height: 44,
    marginTop: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body.regular,
    fontSize: 14,
    color: colors.text,
    padding: 0,
  },
  clearBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
});
