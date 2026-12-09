import { describe, expect, it } from "vitest";
import { timeAgo } from "@/lib/format";
import { deviceStatusFor } from "@/lib/config";

describe("timeAgo", () => {
  it("formats minutes", () =>
    expect(timeAgo(new Date(Date.now() - 5 * 60_000).toISOString())).toBe("5 min ago"));
  it("says never for a device that hasn't checked in", () => expect(timeAgo(null)).toBe("never"));
});

describe("deviceStatusFor", () => {
  const ago = (s: number) => new Date(Date.now() - s * 1000).toISOString();
  it("is online within two report intervals", () =>
    expect(deviceStatusFor(ago(900), 900, false)).toBe("online"));
  it("is idle after missed check-ins", () =>
    expect(deviceStatusFor(ago(3 * 3600), 900, false)).toBe("idle"));
  it("is offline after six hours", () =>
    expect(deviceStatusFor(ago(7 * 3600), 900, false)).toBe("offline"));
  it("expects one-minute check-ins in lost mode", () =>
    expect(deviceStatusFor(ago(600), 900, true)).toBe("idle"));
  it("is offline before the first check-in", () =>
    expect(deviceStatusFor(null, 900, false)).toBe("offline"));
});
