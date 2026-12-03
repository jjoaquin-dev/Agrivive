import { StyleSheet } from "react-native";
import { colors, fonts, radii, spacing, touchTargets } from "../../../theme";

export const stallMediaStyles = StyleSheet.create({
  section: {
    marginTop: spacing.base,
    marginBottom: spacing.base,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  label: {
    fontFamily: fonts.heading.bold,
    fontSize: 16,
    color: colors.text,
  },
  counter: {
    fontFamily: fonts.body.semiBold,
    fontSize: 12,
    color: colors.primary,
  },
  hint: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  loadingText: {
    fontFamily: fonts.body.regular,
    fontSize: 13,
    color: colors.textMuted,
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: touchTargets.min,
    borderRadius: radii.button,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  actionBtnPressed: {
    backgroundColor: colors.primaryLight,
  },
  actionBtnDisabled: {
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  actionBtnText: {
    fontFamily: fonts.body.semiBold,
    fontSize: 14,
    color: colors.primary,
  },
  actionBtnTextDisabled: {
    color: colors.textMuted,
  },
  errorText: {
    fontFamily: fonts.body.medium,
    fontSize: 12,
    color: colors.error,
    marginTop: spacing.xs,
  },
  retryBtn: {
    minHeight: 44,
    justifyContent: "center",
    marginTop: spacing.xs,
  },
  retryText: {
    fontFamily: fonts.body.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
});
