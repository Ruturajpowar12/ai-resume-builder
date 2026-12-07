import User from '../models/User.js';

const PROFILE_LIMITS = {
  fullName: 80,
  email: 254,
  phone: 40,
  location: 120,
  profession: 160,
  linkedin: 500,
  website: 500,
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeUrl(value, label) {
  if (!value) return '';
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : { error: `${label} must use HTTP or HTTPS.` };
  } catch {
    return { error: `${label} must be a valid URL.` };
  }
}

export function validateProfileUpdate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { success: false, error: 'Profile details must be an object.' };
  }

  const profile = {};
  for (const [field, limit] of Object.entries(PROFILE_LIMITS)) {
    if (input[field] === undefined) continue;
    if (typeof input[field] !== 'string') return { success: false, error: `${field} must be text.` };
    const value = input[field].trim();
    if (value.length > limit) return { success: false, error: `${field} must be ${limit} characters or less.` };
    profile[field] = value;
  }
  if (profile.fullName !== undefined && profile.fullName && profile.fullName.length < 2) {
    return { success: false, error: 'Full name must be at least 2 characters.' };
  }
  if (profile.email && !EMAIL_PATTERN.test(profile.email)) {
    return { success: false, error: 'Provide a valid contact email.' };
  }
  for (const field of ['linkedin', 'website']) {
    if (profile[field] === undefined) continue;
    const normalized = normalizeUrl(profile[field], field === 'linkedin' ? 'LinkedIn URL' : 'Website URL');
    if (typeof normalized === 'object') return { success: false, error: normalized.error };
    profile[field] = normalized;
  }
  return { success: true, data: profile, error: null };
}

export async function saveUserProfile(userId, values) {
  const user = await User.findById(userId);
  if (!user) return null;
  const current = user.profile?.toObject?.() || user.profile || {};
  user.profile = { ...current, ...values };
  if (values.fullName) user.name = values.fullName;
  await user.save();
  return user;
}

// Resume imports only fill blank profile fields; hand-edited profile values stay in control.
export async function fillProfileFromResume(userId, extractedInfo = {}) {
  const user = await User.findById(userId);
  if (!user) return null;
  const current = user.profile?.toObject?.() || user.profile || {};
  const validated = validateProfileUpdate(extractedInfo);
  if (!validated.success) return user;
  const profile = { ...current };
  let changed = false;
  for (const [field, value] of Object.entries(validated.data)) {
    if (!profile[field] && value) {
      profile[field] = value;
      changed = true;
    }
  }
  if (changed) {
    user.profile = profile;
    if (!current.fullName && profile.fullName) user.name = profile.fullName;
    await user.save();
  }
  return user;
}

export function profileResponse(user) {
  const profile = user.profile?.toObject?.() || user.profile || {};
  return {
    ...profile,
    accountEmail: user.email,
    fullName: profile.fullName || user.name,
    email: profile.email || user.email,
  };
}
