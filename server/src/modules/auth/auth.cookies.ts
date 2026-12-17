import type { CookieOptions, Response } from "express";

import type { AppConfig } from "../../config/env.js";

export const SESSION_COOKIE_NAME = "releaseproof_session";
export const SESSION_LIFETIME_SECONDS = 2 * 60 * 60;

function sessionCookieOptions(config: AppConfig): CookieOptions {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  };
}

export function setSessionCookie(response: Response, token: string, config: AppConfig): void {
  response.cookie(SESSION_COOKIE_NAME, token, {
    ...sessionCookieOptions(config),
    maxAge: SESSION_LIFETIME_SECONDS * 1000,
  });
}

export function clearSessionCookie(response: Response, config: AppConfig): void {
  response.clearCookie(SESSION_COOKIE_NAME, {
    ...sessionCookieOptions(config),
    expires: new Date(0),
  });
}
