import { User } from '../models/User.js';
import { logActivity } from '../models/Activity.js';
import { issueSession, clearSession } from '../middleware/auth.js';
import { asyncHandler, ApiError } from '../utils/http.js';

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new ApiError(400, 'Enter your email and password');
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !user.active || !(await user.checkPassword(password))) throw new ApiError(401, 'Wrong email or password');
  user.lastLoginAt = new Date();
  await user.save();
  issueSession(res, user);
  req.user = user;
  logActivity(req, 'login', 'user', user._id, user.email);
  res.json({ user: publicUser(user) });
});

export const logout = (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
};

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 8) throw new ApiError(400, 'New password must be at least 8 characters', { newPassword: 'At least 8 characters' });
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.checkPassword(currentPassword || ''))) throw new ApiError(400, 'Current password is wrong', { currentPassword: 'Wrong password' });
  user.password = newPassword;
  await user.save();
  logActivity(req, 'updated', 'user', user._id, 'changed password');
  res.json({ ok: true });
});
