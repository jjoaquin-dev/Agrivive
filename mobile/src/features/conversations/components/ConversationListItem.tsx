import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { MoreVertical } from "lucide-react-native";
import { colors, fonts, radii, spacing } from "../../../theme";
import type { Conversation } from "../types";
import { getAvatarColor, getInitials } from "../utils/avatar";
import { formatRelativeTime } from "../../../utils/dates";

interface ConversationListItemProps {
  conversation: Conversation;
  onPress: () => void;
  onLongPress?: () => void;
}

function parseLastMessage(body: string | null, isMine: boolean): string {
  if (!body) return "No messages yet";
  const match = body.match(/(https?:\/\/[^\s]+?\.(?:png|jpg|jpeg|webp|gif)(?:\?[^\s]*)?)/i);
  const isOnlyPhoto = match && body.replace(match[1], "").trim() === "";
  const preview = isOnlyPhoto ? "Photo" : body;
  return isMine ? `You: ${preview}` : preview;
}

function getWaitingInfo(lastMessageAt: string) {
  const diffMs = Math.max(0, Date.now() - new Date(lastMessageAt).getTime());
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  const label = diffHours < 1 ? `Reply · ${Math.max(1, diffMins)}m` : `Reply · ${diffHours}h`;
  let color: string = colors.textMuted;
  let bg: string = colors.background;

  if (diffHours >= 24) {
    color = colors.error;
    bg = colors.errorSurface;
  } else if (diffHours >= 12) {
    color = colors.warningText;
    bg = colors.warningSurface;
  }

  return { label, color, bg };
}

export function ConversationListItem({ conversation, onPress, onLongPress }: ConversationListItemProps) {
  const [imgError, setImgError] = useState(false);
  const buyerName = conversation.buyerName || "Buyer";
  const initials = getInitials(buyerName);
  const avatarBg = getAvatarColor(buyerName);
  const hasUnread = conversation.unreadCount > 0;
  const isClosed = conversation.status === "closed";
  const isBuyerLast = conversation.lastMessageSenderId === conversation.buyerId;
  const isSellerLast = conversation.lastMessageSenderId === conversation.sellerId;
  const waitingInfo = isBuyerLast && !isClosed ? getWaitingInfo(conversation.lastMessageAt) : null;

  const tagLabel =
    conversation.productName || (conversation.contextType === "order" && conversation.orderId ? `Order #${conversation.orderId.slice(0, 6).toUpperCase()}` : "Stall chat");
  const snippet = parseLastMessage(conversation.lastMessageBody, isSellerLast);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${buyerName}, ${tagLabel}${hasUnread ? `, ${conversation.unreadCount} unread` : ""}`}
      style={({ pressed }) => [styles.row, hasUnread && styles.rowUnread, pressed && styles.pressed]}
    >
      <View style={[styles.avatarBox, { backgroundColor: avatarBg }]}>
        {conversation.buyerImage && !imgError ? (
          <Image source={{ uri: conversation.buyerImage }} style={styles.avatarImage} onError={() => setImgError(true)} />
        ) : (
          <Text style={styles.initialsText}>{initials}</Text>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.nameText, hasUnread && styles.nameTextUnread]} numberOfLines={1}>
            {buyerName}
          </Text>
          <Text style={[styles.timeText, hasUnread && styles.timeTextUnread]}>
            {formatRelativeTime(conversation.lastMessageAt)}
          </Text>
        </View>

        <View style={styles.snippetRow}>
          <Text style={[styles.snippetText, hasUnread && styles.snippetTextUnread]} numberOfLines={1}>
            {snippet}
          </Text>
          {hasUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <View style={styles.tagWrap}>
            {conversation.productImageUrl ? (
              <Image source={{ uri: conversation.productImageUrl }} style={styles.productThumb} />
            ) : null}
            <Text style={styles.tagText} numberOfLines={1}>
              {tagLabel}
            </Text>
          </View>

          <View style={styles.metaRight}>
            {isClosed ? (
              <View style={styles.closedTag}>
                <Text style={styles.closedTagText}>Closed</Text>
              </View>
            ) : waitingInfo ? (
              <View style={[styles.waitingPill, { backgroundColor: waitingInfo.bg }]}>
                <Text style={[styles.waitingPillText, { color: waitingInfo.color }]}>
                  {waitingInfo.label}
                </Text>
              </View>
            ) : null}

            {onLongPress ? (
              <Pressable
                onPress={(e) => { e.stopPropagation(); onLongPress(); }}
                accessibilityRole="button"
                accessibilityLabel={`More options for ${buyerName}`}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.moreBtn}
              >
                <MoreVertical size={16} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: spacing.base,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
  },
  rowUnread: {
    backgroundColor: "#F7FAF2",
    borderLeftColor: colors.primary,
  },
  pressed: { backgroundColor: colors.background },
  avatarBox: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginRight: spacing.md, overflow: "hidden" },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  initialsText: { fontFamily: fonts.heading.bold, fontSize: 16, color: colors.white },
  content: { flex: 1, minWidth: 0 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: spacing.sm },
  nameText: { fontFamily: fonts.heading.semiBold, fontSize: 16, color: colors.text, flex: 1 },
  nameTextUnread: { fontFamily: fonts.heading.bold },
  timeText: { fontFamily: fonts.body.regular, fontSize: 12, color: colors.textMuted },
  timeTextUnread: { color: colors.primaryPressed, fontFamily: fonts.body.semiBold },
  snippetRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginTop: 3 },
  snippetText: { flex: 1, fontFamily: fonts.body.regular, fontSize: 14, color: colors.textMuted },
  snippetTextUnread: { fontFamily: fonts.body.semiBold, color: colors.text },
  unreadBadge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  unreadBadgeText: { fontFamily: fonts.heading.bold, fontSize: 11, color: colors.white },
  metaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginTop: 8 },
  tagWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primarySurface, borderWidth: 1, borderColor: "#DDEBCB", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.full, flexShrink: 1 },
  productThumb: { width: 18, height: 18, borderRadius: 4, marginRight: 5 },
  tagText: { fontFamily: fonts.body.medium, fontSize: 12, color: colors.primaryPressed, flexShrink: 1 },
  metaRight: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 },
  closedTag: { backgroundColor: colors.background, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.full },
  closedTagText: { fontFamily: fonts.body.medium, fontSize: 11, color: colors.textMuted },
  waitingPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.full },
  waitingPillText: { fontFamily: fonts.body.semiBold, fontSize: 11 },
  moreBtn: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
});
