import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export function isPasswordResetEmailConfigured() {
  return Boolean(env.mailHost && env.mailUser && env.mailPassword && env.mailFrom);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export async function sendPasswordResetEmail({ email, name, resetUrl }) {
  if (!isPasswordResetEmailConfigured()) {
    const error = new Error('Password reset email is not configured on the server.');
    error.statusCode = 503;
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: env.mailHost,
    port: env.mailPort,
    secure: env.mailPort === 465,
    auth: { user: env.mailUser, pass: env.mailPassword },
  });
  const safeName = escapeHtml(name || 'there');

  await transporter.sendMail({
    from: env.mailFrom,
    to: email,
    subject: 'Reset your CareerPilot AI password',
    text: `Hello ${name || 'there'},\n\nUse this link to choose a new password. It expires in 30 minutes and works once.\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${safeName},</p><p>Use the button below to choose a new CareerPilot AI password. This link expires in 30 minutes and works once.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
