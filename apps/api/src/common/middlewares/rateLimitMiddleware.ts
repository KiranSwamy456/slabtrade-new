import rateLimit from "express-rate-limit";

import { env } from "@config";

/**
 * Rate limits protect a live server from password guessing. Locally they only
 * get in the way (a few test logins lock you out for 15 minutes), so they are
 * off when NODE_ENV is "development".
 */
const skip = () => env.NODE_ENV === "development";

export const authLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
    errors: [],
  },
});

export const authRegisterRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
    errors: [],
  },
});

export const authRefreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many refresh attempts. Please try again later.",
    errors: [],
  },
});

export const authLogoutRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many logout requests. Please try again later.",
    errors: [],
  },
});
