/**
 * Cryptographic & session utilities using Web Crypto API (Cloudflare Workers compatible).
 */

const encoder = new TextEncoder();

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

export async function hashPassword(password, customSalt = null) {
  const saltBytes = customSalt
    ? encoder.encode(customSalt)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltStr = customSalt || toHex(saltBytes);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(saltStr),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return `pbkdf2$${saltStr}$${toHex(derived)}`;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('pbkdf2$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, saltStr] = parts;
  const candidate = await hashPassword(password, saltStr);
  // Constant-time comparison
  if (candidate.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}

function getSessionSecret(env) {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) {
    return env.SESSION_SECRET;
  }
  if (env.APP_ENV === 'development' || !env.APP_ENV) {
    return 'dev-only-cash-lifeline-secret-change-in-prod';
  }
  throw new Error('SESSION_SECRET is required in production');
}

async function signHmac(data, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return toHex(sig);
}

export async function createSessionToken(user, env) {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    vendor_id: user.vendor_id || null,
    company: user.company || 'Kaveri Auto Components',
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  const sig = await signHmac(encoded, getSessionSecret(env));
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(token, env) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = await signHmac(encoded, getSessionSecret(env));
  if (sig.length !== expectedSig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  if (diff !== 0) return null;

  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(encoded))));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

// Lightweight per-isolate rate limiter for auth and write endpoints
const rateBuckets = new Map();
export function checkRateLimit(key, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}
