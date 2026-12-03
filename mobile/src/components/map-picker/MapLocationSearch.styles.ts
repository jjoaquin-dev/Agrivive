import { StyleSheet } from "react-native";
import { colors, fonts, radii, spacing, touchTargets } from "../../theme";

export const mapLocationSearchStyles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minHeight: touchTargets.min,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.card,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body.regular,
    fontSize: 14,
    color: colors.text,
    paddingVertical: spacing.xs,
  },
  clearButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  searchButton: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.button,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchButtonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  searchButtonText: {
    fontFamily: fonts.body.semiBold,
    fontSize: 13,
    color: colors.white,
  },
  hint: {
    fontFamily: fonts.body.regular,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  errorText: {
    fontFamily: fonts.body.medium,
    fontSize: 12,
    color: colors.error,
    marginTop: spacing.xs,
  },
  resultsCard: {
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    overflow: "hidden",
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultRowLast: {
    borderBottomWidth: 0,
  },
  resultRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  resultTextWrap: {
    flex: 1,
  },
  resultTitle: {
    fontFamily: fonts.body.semiBold,
    fontSize: 13,
    color: colors.text,
  },
  resultAddress: {
    fontFamily: fonts.body.regular,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyText: {
    fontFamily: fonts.body.regular,
    fontSize: 12,
    color: colors.textMuted,
    padding: spacing.md,
  },
});
