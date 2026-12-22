const PLACEHOLDER_ORIGIN = "http://interne.invalid";

/**
 * Renvoie un chemin interne sûr pour une redirection, ou `fallback`.
 * Refuse les URL absolues, protocol-relative (`//hote`, `/\hote`),
 * les caractères de contrôle et tout ce qui changerait d'origine
 * une fois résolu par le navigateur.
 */
export function safeInternalPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;

  try {
    const url = new URL(value, PLACEHOLDER_ORIGIN);
    if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
