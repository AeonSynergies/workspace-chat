import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";
const isDevelopment = process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test";

// JSON logs in production (for log aggregation - Datadog/CloudWatch/etc all
// expect structured lines), pretty-printed with colors in development.
// Silent-by-default in tests unless a real level is set, so the test
// suite's (expected) error-path assertions don't spam stdout.
const pinoLogger = pino({
  level: process.env.LOG_LEVEL ?? (isProduction ? "info" : isDevelopment ? "debug" : "silent"),
  transport: isProduction
    ? undefined
    : {
        target: "pino-pretty",
        options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" },
      },
});

// Thin (msg, data) wrapper over pino's own (data, msg) call order - reads
// better at call sites ("what happened" first, structured detail second)
// and keeps every call site from having to remember pino's argument order.
// `debug` only ever emits in development - see the level above, "test" and
// "production" both exclude it.
export const logger = {
  info: (msg: string, data?: Record<string, unknown>) => pinoLogger.info(data ?? {}, msg),
  warn: (msg: string, data?: Record<string, unknown>) => pinoLogger.warn(data ?? {}, msg),
  error: (msg: string, error?: unknown) => pinoLogger.error({ err: error }, msg),
  debug: (msg: string, data?: Record<string, unknown>) => pinoLogger.debug(data ?? {}, msg),
};
