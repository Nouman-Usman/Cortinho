import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

// In-memory store for short-lived auth tokens (valid for 5 minutes)
// This avoids the need for a DB table for a transient value.
const pendingTokens = new Map<string, { sessionToken: string; expiresAt: number }>();

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: Express) {
  /**
   * Step 1: OAuth provider redirects here with code + state.
   * We exchange the code for a session token, store it in a short-lived
   * in-memory map, then redirect the browser to /auth/complete?t=<key>.
   * This two-step approach avoids Safari ITP blocking cookies set during
   * cross-origin redirects.
   */
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      // Generate a one-time key and store the session token temporarily
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      pendingTokens.set(key, { sessionToken, expiresAt: Date.now() + 5 * 60 * 1000 });

      // Redirect to the same-origin completion page — Safari trusts cookies set here
      res.redirect(302, `/auth/complete?t=${encodeURIComponent(key)}`);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });

  /**
   * Step 2: The browser (now on the same origin) calls this endpoint to
   * exchange the one-time key for a session cookie.
   * Safari allows cookies set by same-origin requests.
   */
  app.get("/api/oauth/set-cookie", (req: Request, res: Response) => {
    const key = getQueryParam(req, "t");
    if (!key) {
      res.status(400).json({ error: "Missing token key" });
      return;
    }

    const entry = pendingTokens.get(key);
    if (!entry || entry.expiresAt < Date.now()) {
      pendingTokens.delete(key);
      res.status(400).json({ error: "Token expired or not found" });
      return;
    }

    pendingTokens.delete(key);

    const cookieOptions = getSessionCookieOptions(req);
    res.cookie(COOKIE_NAME, entry.sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
    res.json({ ok: true });
  });
}
