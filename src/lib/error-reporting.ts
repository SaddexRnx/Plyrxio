/** Logs errors caught by the root error boundary, with the page they happened on. */
export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const detail =
    error instanceof Response
      ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`
      : error;
  console.error("[app error]", detail, { route: window.location.pathname, ...context });
}
