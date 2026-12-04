import "server-only"

import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { Ratelimit } from "@upstash/ratelimit"

import { clientKey, createMemoryRateLimiter, type RateLimiter } from "@/lib/rate-limit"
import { getRedis } from "@/lib/redis"

// Login for the private ops dashboards /growth and /skill-growth (one login for both).
// The username and password come from OPS_USERNAME and OPS_PASSWORD (never from code).
// A correct login sets an httpOnly cookie "<expiry>.<signature>"; the signature is an HMAC keyed
// by the credentials, so changing the password logs every browser out.
// Claude pushes tasks and reports with "Authorization: Bearer <OPS_AGENT_SECRET>" (all three dashboards).

export const SESSION_COOKIE = "ops_session"
export const SESSION_DAYS = 7
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000

function credentials() {
  const username = process.env.OPS_USERNAME ?? ""
  const password = process.env.OPS_PASSWORD ?? ""
  return username && password.length >= 8 ? { username, password } : null
}

export const isLoginConfigured = () => credentials() !== null

const sha = (value: string) => createHash("sha256").update(value).digest()
const sameText = (a: string, b: string) => timingSafeEqual(sha(a), sha(b))

function signingKey() {
  const c = credentials()
  return c ? sha(`ops-session:${c.username}:${c.password}`) : null
}

const sign = (expiry: number, key: Buffer) => createHmac("sha256", key).update(`ops:${expiry}`).digest("base64url")

/** True when both the username and password match. Compares in constant time. */
export function checkCredentials(username: unknown, password: unknown) {
  const c = credentials()
  if (!c || typeof username !== "string" || typeof password !== "string") return false
  const userOk = sameText(username.trim().toLowerCase(), c.username.toLowerCase())
  const passOk = sameText(password, c.password)
  return userOk && passOk
}

export function createSessionValue(now = Date.now()) {
  const key = signingKey()
  if (!key) return null
  const expiry = now + SESSION_MS
  return `${expiry}.${sign(expiry, key)}`
}

export function isValidSessionValue(value: string | undefined, now = Date.now()) {
  const key = signingKey()
  if (!key || !value) return false
  const [expiryText, signature = ""] = value.split(".")
  const expiry = Number(expiryText)
  if (!Number.isSafeInteger(expiry) || expiry <= now) return false
  return sameText(signature, sign(expiry, key))
}

function readCookie(req: Request, name: string) {
  const header = req.headers.get("cookie") ?? ""
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=")
    if (k === name) return decodeURIComponent(v.join("="))
  }
  return undefined
}

export function isOpsSession(req: Request, now = Date.now()) {
  return isValidSessionValue(readCookie(req, SESSION_COOKIE), now)
}

/** Blocks cross-site form posts: a POST must come from this site. */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin")
  if (!origin) return true
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host)
  } catch {
    return false
  }
}

export function sessionCookieHeader(value: string, maxAgeSeconds = SESSION_MS / 1000) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : ""
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`
}

export const clearSessionCookieHeader = () => sessionCookieHeader("", 0)

/** True when the request carries "Authorization: Bearer <OPS_AGENT_SECRET>". Fails closed. */
export function isIngestRequest(req: Request) {
  const secret = process.env.OPS_AGENT_SECRET ?? ""
  if (secret.length < 24) return false
  const header = req.headers.get("authorization") ?? ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : ""
  return token.length > 0 && sameText(token, secret)
}

let limiter: RateLimiter | undefined

/** 5 login attempts per 15 minutes per client, shared across instances when Redis is set. */
export function getLoginRateLimiter(): RateLimiter {
  if (limiter) return limiter
  const redis = getRedis()
  if (redis) {
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "15 m"),
      prefix: "rl:ops-login",
    })
    limiter = { kind: "redis", limit: (key) => ratelimit.limit(key) }
  } else {
    limiter = createMemoryRateLimiter(5, 15 * 60 * 1000)
  }
  return limiter
}

export const loginClientKey = (req: Request) => `ops-login:${clientKey(req)}`
