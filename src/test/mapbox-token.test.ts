import { describe, expect, it } from "vitest";
import { cleanMapboxToken } from "@/lib/mapbox-token";

const T = "pk.eyJ1IjoiZXhhbXBsZSJ9.abc_DEF-123";

describe("cleanMapboxToken", () => {
  it("passes a clean token through", () => expect(cleanMapboxToken(T)).toBe(T));
  it("strips quotes and whitespace", () => {
    expect(cleanMapboxToken(`  "${T}"\n`)).toBe(T);
    expect(cleanMapboxToken(`'${T}'`)).toBe(T);
  });
  it("extracts the token from a pasted NAME=value line", () =>
    expect(cleanMapboxToken(`MAPBOX_PUBLIC_TOKEN=${T}`)).toBe(T));
  it("handles a missing secret", () => expect(cleanMapboxToken(undefined)).toBe(""));
  it("leaves a non-pk value visible so the map can explain it", () =>
    expect(cleanMapboxToken('"sk.secret"')).toBe("sk.secret"));
});
