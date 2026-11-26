import crypto from 'node:crypto';
import { promisify } from 'node:util';
import mongoose from 'mongoose';

/* Passwords: scrypt (built into Node, runs off the main thread) — "scrypt$<salt>$<hash>" */
const scrypt = promisify(crypto.scrypt);
const KEYLEN = 64;

async function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('base64');
  const hash = await scrypt(plain, salt, KEYLEN);
  return `scrypt$${salt}$${hash.toString('base64')}`;
}

async function verifyPassword(plain, stored) {
  const [scheme, salt, hash] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await scrypt(String(plain), salt, expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['admin', 'editor'], default: 'editor' },
    active: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  { timestamps: true },
);

userSchema.pre('save', async function hash() {
  if (this.isModified('password')) this.password = await hashPassword(this.password);
});

userSchema.methods.checkPassword = function checkPassword(plain) {
  return verifyPassword(plain, this.password);
};

export const User = mongoose.model('User', userSchema);
