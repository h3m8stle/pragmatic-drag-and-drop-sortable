declare const process: { env: { NODE_ENV?: string } };

/** Points out mistakes during development. Bundlers remove it for production. */
export function warn(message: string, details: Record<string, unknown>) {
  if (process.env.NODE_ENV !== "production") {
    // oxlint-disable-next-line no-console
    console.warn(message, details);
  }
}
