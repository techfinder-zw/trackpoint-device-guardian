import { describe, expect, it } from "vitest";
import { timeAgo } from "@/lib/format";
import { demoDevices, demoHistory } from "@/lib/data/demo-data";

describe("timeAgo", () => {
  it("formats minutes", () => expect(timeAgo(new Date(Date.now() - 5 * 60_000).toISOString())).toBe("5 min ago"));
});
describe("demo data", () => {
  it("is always flagged as demo", () => {
    expect(demoDevices().every((d) => d.isDemo)).toBe(true);
    expect(demoHistory("dev-1").every((p) => p.isDemo)).toBe(true);
  });
});
