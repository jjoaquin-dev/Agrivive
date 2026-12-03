import { StyleSheet } from "react-native";
import { colors, fonts, radii, spacing } from "../../theme";
import { profileColors } from "./profileTokens";

export const profileEditStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: profileColors.cream },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.base, paddingTop: spacing.md, paddingBottom: spacing.xl },
  section: { fontFamily: fonts.heading.bold, fontSize: 18, color: colors.text, marginBottom: spacing.md },
  sectionGap: { marginTop: spacing.lg },
  fieldLabel: { fontFamily: fonts.body.medium, fontSize: 14, color: colors.text, marginBottom: spacing.xs },
  hint: { fontFamily: fonts.body.regular, fontSize: 13, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.base },
  errorBox: { backgroundColor: profileColors.redSoft, borderWidth: 1, borderColor: colors.error, borderRadius: 10, padding: spacing.md, marginBottom: spacing.base },
  errorText: { color: colors.error, fontFamily: fonts.body.medium, fontSize: 13 },
  hoursLink: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.white, borderWidth: 1, borderColor: profileColors.border, borderRadius: radii.card, padding: spacing.md, marginBottom: spacing.sm, minHeight: 56 },
  hoursIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" },
  hoursText: { flex: 1 },
  hoursTitle: { fontFamily: fonts.heading.bold, fontSize: 14, color: colors.text },
  hoursHint: { fontFamily: fonts.body.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  bar: { paddingHorizontal: spacing.base, paddingTop: spacing.md, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: profileColors.border },
});
