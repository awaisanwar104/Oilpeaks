import "server-only";

/*
  Minimal structured logger — emits one JSON object per line so logs are
  machine-parseable in Netlify's function logs (and easy to ship to a log
  drain or an APM later). No external dependency.

  If you later add Sentry, forward `error()` calls to it from one place here;
  nothing else in the app needs to change.
*/

type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

function emit(level: Level, event: string, fields?: Fields, err?: unknown) {
  const line: Fields = {
    t: new Date().toISOString(),
    level,
    event,
    ...fields,
  };
  if (err instanceof Error) {
    line.err = err.message;
    if (process.env.NODE_ENV !== "production") line.stack = err.stack;
  } else if (err !== undefined) {
    line.err = String(err);
  }
  const out = JSON.stringify(line);
  if (level === "error") console.error(out);
  else if (level === "warn") console.warn(out);
  else console.log(out);
}

export const log = {
  debug: (event: string, fields?: Fields) => emit("debug", event, fields),
  info: (event: string, fields?: Fields) => emit("info", event, fields),
  warn: (event: string, fields?: Fields) => emit("warn", event, fields),
  /** Record a handled error with context. `event` is a stable short code. */
  error: (event: string, err: unknown, fields?: Fields) =>
    emit("error", event, fields, err),
};
