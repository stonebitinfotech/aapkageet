import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

export const notFound = (req, res) => res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details;

  if (err.name === 'ValidationError') {
    status = 400;
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = Object.values(details)[0] || 'Please check the form';
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `This ${field} is already used`;
    details = { [field]: message };
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'File is too large (max 25 MB)';
  }

  // our own errors (ApiError) are meant for the user; anything unexpected is logged and hidden
  const unexpected = status >= 500 && !(err instanceof ApiError);
  if (unexpected) console.error(err);
  res.status(status).json({ message: unexpected && env.isProduction ? 'Something went wrong' : message, details });
}

/* Limits for login and public forms. */
export const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many login attempts, try again in 15 minutes' } });
export const formLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests, please try again later' } });
