import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const MAX_SIDE = 1080;

/**
 * Makes a photo small enough for weak mobile data: longest side 1080px, JPEG at 65%.
 * Pass width and height from the picker to skip decoding the full photo twice.
 */
export async function shrinkImage(uri: string, width?: number | null, height?: number | null): Promise<string> {
  try {
    let w = typeof width === "number" && width > 0 ? width : 0;
    let h = typeof height === "number" && height > 0 ? height : 0;
    if (!w || !h) {
      const original = await ImageManipulator.manipulate(uri).renderAsync();
      w = original.width;
      h = original.height;
    }
    const longest = Math.max(w, h);
    let context = ImageManipulator.manipulate(uri);
    if (longest > MAX_SIDE) {
      context = w >= h ? context.resize({ width: MAX_SIDE }) : context.resize({ height: MAX_SIDE });
    }
    const result = await (await context.renderAsync()).saveAsync({ compress: 0.65, format: SaveFormat.JPEG });
    return result.uri;
  } catch (error) {
    console.warn("Could not shrink the photo, sending the original", error);
    return uri;
  }
}
