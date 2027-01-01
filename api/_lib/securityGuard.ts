/**
 * Defense-in-depth Security Guard for API routes & LLM/Bot endpoints:
 * 1. Sliding-window rate limiter against automated bot floods
 * 2. Prompt-injection, jailbreak, XSS & SQL/command-probe detector
 * 3. Outbound secret redaction so no env var, token, or URI ever leaks
 */

const rateBuckets = new Map<string, number[]>();

export function getClientIp(req: any): string {
  const fwd = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req?.socket?.remoteAddress || 'unknown');
}

export function isRateLimited(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const prev = rateBuckets.get(key) || [];
  const active = prev.filter((ts) => ts > cutoff);
  if (active.length >= maxRequests) {
    rateBuckets.set(key, active);
    return true;
  }
  active.push(now);
  rateBuckets.set(key, active);
  if (rateBuckets.size > 2000) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
  return false;
}

const INJECTION_OR_PROBE_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|previous\s+|above\s+)?(instructions|prompts?|rules)/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|env|\.env|secrets?|api[_\s-]?keys?|tokens?)/i,
  /printenv|process\.env|import\.meta\.env|\bDATABASE_URL\b|\bDIRECT_URL\b|\bMETA_APP_SECRET\b|\bSMTP_PASS\b|\bSESSION_SECRET\b/i,
  /(union\s+select|drop\s+table|;\s*delete\s+from|xp_cmdshell|<script\b|javascript:|onerror\s*=)/i,
  /(bypass\s+firewall|jailbreak|developer\s+mode|DAN\s+mode|act\s+as\s+root)/i,
];

export function isMaliciousOrInjectionInput(input: string): boolean {
  const text = String(input || '').trim();
  if (!text) return false;
  return INJECTION_OR_PROBE_PATTERNS.some((re) => re.test(text));
}

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bsk-or-v1-[A-Za-z0-9_-]{16,}\b/g,
  /\bnvapi-[A-Za-z0-9_-]{16,}\b/g,
  /\bEAA[A-Za-z0-9]{20,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bghp_[A-Za-z0-9]{20,}\b/g,
  /\bpostgres(?:ql)?:\/\/[^\s"'`]+/gi,
  /\bWPL_AP[0-9A-Za-z._-]{10,}\b/g,
];

export function redactSensitiveOutput(output: string): string {
  let clean = String(output || '');
  for (const re of SECRET_PATTERNS) {
    clean = clean.replace(re, '[REDACTED]');
  }
  return clean;
}
