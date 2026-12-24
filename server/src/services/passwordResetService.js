import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { sendPasswordResetEmail } from './emailService.js';

const TOKEN_LIFETIME_MS = 30 * 60 * 1000;

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  if (!user) return;

  const token = randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + TOKEN_LIFETIME_MS);
  await user.save();

  const resetUrl = new URL('/reset-password', env.clientOrigin);
  resetUrl.searchParams.set('token', token);
  try {
    await sendPasswordResetEmail({ email: user.email, name: user.name, resetUrl: resetUrl.toString() });
  } catch (error) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    throw error;
  }
}

export async function updatePasswordWithResetToken(token, password) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.findOneAndUpdate({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }, {
    $set: { password: passwordHash },
    $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
  }, { new: true, runValidators: true });

  return Boolean(user);
}
