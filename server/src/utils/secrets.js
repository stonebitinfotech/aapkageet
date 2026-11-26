import crypto from 'node:crypto';
import { env } from '../config/env.js';

/* AES-256-GCM for secrets kept in the database (Razorpay secret, SMTP password). */
const key = crypto.createHash('sha256').update(env.encryptionKey).digest();

export function encrypt(plain) {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join(':');
}

export function decrypt(stored) {
  if (!stored) return '';
  const [version, iv, tag, data] = stored.split(':');
  if (version !== 'v1') return '';
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}

/* "rzp_test_••••••Ab12" for showing a secret without revealing it */
export const mask = (value) => (value ? `${'•'.repeat(8)}${String(value).slice(-4)}` : '');
