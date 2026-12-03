import { describe, expect, test } from "bun:test";
import { aboutFieldsToSave, cleanAboutText } from "./index";

describe("product about text", () => {
  test("empty or blank text becomes nothing", () => {
    expect(cleanAboutText("   ")).toBeNull();
    expect(cleanAboutText(undefined)).toBeNull();
    expect(cleanAboutText("  Cool,   dry place ")).toBe("Cool, dry place");
  });
  test("only sent fields are saved", () => {
    expect(aboutFieldsToSave({})).toEqual({});
    expect(aboutFieldsToSave({ bestFor: " sinigang " })).toEqual({ bestFor: "sinigang" });
    expect(aboutFieldsToSave({ description: "" })).toEqual({ description: null });
  });
});
