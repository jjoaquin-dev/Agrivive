import { StyleSheet } from "react-native";
import { colors, fonts, spacing } from "../../theme";
import { profileColors } from "./profileTokens";

export const profileSetupStyles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: profileColors.cream },
  keyboardContainer: { flex: 1 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.sm, minHeight: 48 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  topTitle: { fontFamily: fonts.body.medium, fontSize: 15, color: colors.textMuted },
  scrollContent: { paddingHorizontal: spacing.base, paddingTop: spacing.xs, paddingBottom: spacing.xl },
  header: { marginBottom: spacing.lg },
  title: { fontFamily: fonts.heading.bold, fontSize: 28, color: colors.text },
  subtitle: { fontFamily: fonts.body.regular, fontSize: 15, color: colors.textMuted, marginTop: 2 },
  fieldLabel: { fontFamily: fonts.body.medium, fontSize: 14, color: colors.text, marginBottom: 2 },
  fieldHint: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.textMuted, marginBottom: spacing.sm },
  afterMap: { marginTop: spacing.base },
  errorBox: { backgroundColor: profileColors.redSoft, borderWidth: 1, borderColor: colors.error, borderRadius: 10, padding: spacing.md, marginBottom: spacing.base },
  errorBoxText: { color: colors.error, fontSize: 13, fontFamily: fonts.body.medium },
  partBadge: { fontFamily: fonts.body.semiBold, fontSize: 13, color: colors.primary, marginTop: spacing.md },
  bar: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.base, paddingTop: spacing.md, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: profileColors.border },
  navButton: { flex: 1 },
  reviewCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: profileColors.border, borderRadius: 12, padding: spacing.md, marginBottom: spacing.sm },
  reviewHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.xs },
  reviewTitle: { fontFamily: fonts.body.semiBold, fontSize: 15, color: colors.text },
  reviewEdit: { paddingHorizontal: spacing.xs, paddingVertical: 4 },
  reviewEditText: { fontFamily: fonts.body.semiBold, fontSize: 13, color: colors.primary },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, marginTop: 4 },
  reviewLabel: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.textMuted },
  reviewValue: { flex: 1, textAlign: "right", fontFamily: fonts.body.medium, fontSize: 13, color: colors.text },
  termsCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: profileColors.border, borderRadius: 12, padding: spacing.md, marginTop: spacing.xs },
});
