import { describe, expect, test } from "bun:test";
import { isInsideDavaoCity } from "./index";

describe("isInsideDavaoCity", () => {
  test("accepts known Davao City markets and districts", () => {
    expect(isInsideDavaoCity(7.0672, 125.6032)).toBe(true); // Bankerohan Public Market
    expect(isInsideDavaoCity(7.0811, 125.6221)).toBe(true); // Agdao Public Market
    expect(isInsideDavaoCity(7.0218, 125.4946)).toBe(true); // Davao Food Terminal Complex (Toril)
    expect(isInsideDavaoCity(7.187, 125.454)).toBe(true); // Calinan
    expect(isInsideDavaoCity(7.267, 125.662)).toBe(true); // Lasang
    expect(isInsideDavaoCity(7.46, 125.25)).toBe(true); // Marilog
  });

  test("rejects outside cities, Samal Island, and invalid coordinates", () => {
    expect(isInsideDavaoCity(7.073, 125.714)).toBe(false); // Samal Island (IGACOS)
    expect(isInsideDavaoCity(7.308, 125.684)).toBe(false); // Panabo
    expect(isInsideDavaoCity(7.447, 125.809)).toBe(false); // Tagum
    expect(isInsideDavaoCity(6.749, 125.357)).toBe(false); // Digos
    expect(isInsideDavaoCity(14.5995, 120.9842)).toBe(false); // Manila
    expect(isInsideDavaoCity(Number.NaN, 125.6)).toBe(false);
  });
});
