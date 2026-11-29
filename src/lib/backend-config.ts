type PublicBackendConfig = { url: string; key: string };
type ConfigSource = { url: string | undefined; key: string | undefined };

/** Keep each URL/key pair together; only publishable configuration may be bundled. */
export function resolvePublicBackend(runtime: ConfigSource, bundled: ConfigSource): PublicBackendConfig {
  if (runtime.url && runtime.key) return { url: runtime.url, key: runtime.key };
  if (bundled.url && bundled.key) return { url: bundled.url, key: bundled.key };
  throw new Error("Backend não configurado");
}