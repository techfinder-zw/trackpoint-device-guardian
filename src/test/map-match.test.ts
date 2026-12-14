import { afterEach, describe, expect, it, vi } from "vitest";
import { snapRoute } from "@/lib/map-match";

const ROAD: [number, number][] = [
  [31.0, -17.9],
  [31.005, -17.895],
  [31.01, -17.89],
];

function stubFetch(handler: (url: string) => unknown) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      const body = handler(url);
      return { ok: body != null, json: async () => body } as Response;
    }),
  );
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("snapRoute", () => {
  it("routes a long gap between two fixes along roads and marks it estimated", async () => {
    const calls = stubFetch((url) =>
      url.includes("/directions/")
        ? { code: "Ok", routes: [{ distance: 1700, geometry: { coordinates: ROAD } }] }
        : null,
    );
    const pieces = await snapRoute(
      [
        { lng: 31.0, lat: -17.9 },
        { lng: 31.01, lat: -17.89 },
      ],
      "pk.test-a",
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain("/directions/v5/mapbox/driving/31,-17.9;31.01,-17.89");
    expect(pieces).toEqual([{ coords: ROAD, estimated: true }]);
  });

  it("snaps closely spaced fixes with map matching and does not mark them estimated", async () => {
    const calls = stubFetch((url) =>
      url.includes("/matching/")
        ? {
            code: "Ok",
            tracepoints: [{}, {}, {}],
            matchings: [{ geometry: { coordinates: ROAD } }],
          }
        : null,
    );
    const pieces = await snapRoute(
      [
        { lng: 31.0, lat: -17.9 },
        { lng: 31.001, lat: -17.9 },
        { lng: 31.002, lat: -17.9 },
      ],
      "pk.test-b",
    );
    expect(calls[0]).toContain("/matching/v5/mapbox/walking/");
    expect(pieces).toEqual([{ coords: ROAD, estimated: false }]);
  });

  it("falls back to a straight estimated line when no road route is found", async () => {
    stubFetch(() => null);
    const pieces = await snapRoute(
      [
        { lng: 31.0, lat: -17.9 },
        { lng: 31.01, lat: -17.89 },
      ],
      "pk.test-c",
    );
    expect(pieces).toEqual([
      {
        coords: [
          [31.0, -17.9],
          [31.01, -17.89],
        ],
        estimated: true,
      },
    ]);
  });

  it("draws nothing for a phone that only wobbles on the spot", async () => {
    const calls = stubFetch(() => null);
    const pieces = await snapRoute(
      [
        { lng: 31.0, lat: -17.9 },
        { lng: 31.0001, lat: -17.9001 },
        { lng: 31.0, lat: -17.90005 },
      ],
      "pk.test-d",
    );
    expect(pieces).toBeNull();
    expect(calls).toHaveLength(0);
  });
});
