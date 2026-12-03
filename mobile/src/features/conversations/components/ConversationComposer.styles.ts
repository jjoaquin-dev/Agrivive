import { StyleSheet } from "react-native";
import { colors, fonts, spacing } from "../../../theme";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryLight,
  },
  disabled: { opacity: 0.5 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 22,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: "#E5E2DA",
    paddingHorizontal: spacing.base,
    paddingVertical: 11,
    fontFamily: fonts.body.regular,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  sendBtnDisabled: { backgroundColor: "#E5E2DA" },
});
