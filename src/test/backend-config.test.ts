import { describe, expect, it } from "vitest";
import { resolvePublicBackend } from "@/lib/backend-config";

const bundled = { url: "https://public-backend.example", key: "sb_publishable_test" };

describe("external hosting backend configuration", () => {
  it("uses the bundled public pair when the host has no runtime variables", () => {
    expect(resolvePublicBackend({ url: undefined, key: undefined }, bundled)).toEqual(bundled);
  });

  it("keeps a complete runtime pair authoritative", () => {
    const runtime = { url: "https://runtime-backend.example", key: "sb_publishable_runtime" };
    expect(resolvePublicBackend(runtime, bundled)).toEqual(runtime);
  });

  it("does not mix an incomplete runtime configuration with another backend", () => {
    expect(resolvePublicBackend({ url: "https://other-backend.example", key: undefined }, bundled)).toEqual(bundled);
  });

  it("rejects a configuration with no complete pair", () => {
    expect(() => resolvePublicBackend({ url: undefined, key: undefined }, { url: undefined, key: undefined })).toThrow("Backend não configurado");
  });
});