import crypto from 'node:crypto';

export const OTP_TTL_MINUTES = 5;   // codes expire after 5 minutes
export const OTP_MAX_ATTEMPTS = 5;  // wrong guesses allowed per code

// 6-digit numeric code, zero-padded.
export function generateCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

// We never store the raw code. Hash it with the phone as a salt-ish binder.
export function hashCode(phone, code) {
  return crypto.createHash('sha256').update(`${phone}:${code}`).digest('hex');
}

// Constant-time comparison to avoid timing attacks.
export function codeMatches(phone, code, storedHash) {
  const attempt = hashCode(phone, code);
  const a = Buffer.from(attempt);
  const b = Buffer.from(storedHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Pluggable SMS sender.
// In development we just print the code to the server console — no Twilio needed.
// In production, swap this for a real provider (Twilio, MessageBird, etc.).
export async function sendSms(phone, code) {
  if (process.env.SMS_PROVIDER === 'twilio') {
    // TODO: integrate Twilio here when you're ready to send real texts.
    throw new Error('Twilio not configured yet');
  }
  console.log(`\n[DEV SMS] Code for ${phone}: ${code}\n`);
}
