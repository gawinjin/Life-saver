/**
 * Telegram bot middleware for security and rate limiting.
 * Enforces user ID restrictions — zero public access.
 */

import type { Context, NextFunction } from "grammy";
import { config } from "../config.js";

/**
 * Only allow messages from explicitly authorized user IDs.
 * All other messages are silently dropped.
 */
export async function authMiddleware(
  ctx: Context,
  next: NextFunction
): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId || !config.telegram.allowedUserIds.includes(userId)) {
    console.warn(
      `Unauthorized access attempt from user ${userId ?? "unknown"}`
    );
    return; // Silently drop — no information leakage
  }
  await next();
}

/**
 * Simple rate limiter to prevent abuse even from authorized users.
 */
const rateLimitMap = new Map<number, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 20;

export async function rateLimitMiddleware(
  ctx: Context,
  next: NextFunction
): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) return;

  const now = Date.now();
  const timestamps = rateLimitMap.get(userId) ?? [];

  // Remove expired timestamps
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    await ctx.reply("You're sending messages too fast. Please slow down.");
    return;
  }

  recent.push(now);
  rateLimitMap.set(userId, recent);

  await next();
}
