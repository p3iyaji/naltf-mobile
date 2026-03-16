/**
 * Dev-only logger. In production (__DEV__ === false) these are no-ops
 * so we never leak tokens or sensitive data in logs.
 */
const isDev = typeof __DEV__ !== "undefined" && __DEV__;

function noop() {}

export const logger = {
  log: isDev ? console.log.bind(console) : noop,
  warn: isDev ? console.warn.bind(console) : noop,
  info: isDev ? console.info.bind(console) : noop,
  debug: isDev ? (console.debug || console.log).bind(console) : noop,
  error: console.error.bind(console), // Always log errors for diagnostics
};

/** Redact sensitive keys from an object for safe logging. */
export function redact(obj: Record<string, unknown>, keys: string[] = ["password", "token", "authorization"]): Record<string, unknown> {
  const out = { ...obj };
  for (const key of keys) {
    if (key in out) (out as Record<string, unknown>)[key] = "[REDACTED]";
  }
  return out;
}
