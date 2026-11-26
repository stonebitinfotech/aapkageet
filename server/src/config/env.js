import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function required(name) {
  const value = process.env[name];
  if (!value || value.startsWith('change-me')) throw new Error(`Set ${name} in server/.env`);
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5107,
  host: process.env.HOST || '127.0.0.1',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/aapkageet',
  siteUrl: (process.env.SITE_URL || 'https://aapkageet.in').replace(/\/$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  jwtSecret: required('JWT_SECRET'),
  encryptionKey: required('ENCRYPTION_KEY'),
  serverRoot: root,
  uploadDir: path.join(root, 'uploads'),
  siteDist: path.resolve(root, process.env.SITE_DIST || '../dist'),
  projectRoot: path.resolve(root, '..'),
  // TEST_PAYMENTS=true: a fake payment window instead of Razorpay, for trying the order flow without money.
  // Never active in production, whatever .env says.
  testPayments: process.env.TEST_PAYMENTS === 'true' && process.env.NODE_ENV !== 'production',
};

if (process.env.TEST_PAYMENTS === 'true' && process.env.NODE_ENV === 'production') {
  console.warn('TEST_PAYMENTS is ignored because NODE_ENV=production: real Razorpay payments are used.');
}
