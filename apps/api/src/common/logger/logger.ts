import pino from "pino";
import { env } from "@config";

const isDevelopment = env.NODE_ENV === "development";

/** Login tokens must never reach the logs: anyone reading them could sign in. */
export const redact = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
];

export const logger = pino({
  level: isDevelopment ? "debug" : "info",

  redact,

  transport: isDevelopment
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "SYS:standard",
          ignore: "pid,hostname",
          singleLine: false,
        },
      }
    : undefined,

  base: undefined,

  timestamp: pino.stdTimeFunctions.isoTime,
});
