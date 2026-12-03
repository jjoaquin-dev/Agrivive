import { StyleSheet } from "react-native";
import { colors, fonts, radii, spacing } from "../../../theme";

export const lightboxStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#0B0D0C",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  counterWrap: {
    alignItems: "center",
    gap: 2,
  },
  counterText: {
    fontFamily: fonts.heading.bold,
    fontSize: 14,
    color: colors.white,
  },
  kindText: {
    fontFamily: fonts.body.medium,
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.72)",
  },
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  videoBox: {
    width: "100%",
    height: "100%",
    backgroundColor: "#000000",
  },
  webview: {
    flex: 1,
    backgroundColor: "#000000",
  },
  missingBox: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.xl,
  },
  missingText: {
    fontFamily: fonts.body.medium,
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    textAlign: "center",
  },
  navBtn: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(11, 13, 12, 0.68)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  navLeft: { left: spacing.sm },
  navRight: { right: spacing.sm },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    opacity: 0.6,
    backgroundColor: "#1B201D",
    alignItems: "center",
    justifyContent: "center",
  },
  thumbActive: {
    borderColor: colors.white,
    opacity: 1,
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
});
