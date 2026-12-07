import User from '../models/User.js';
import { profileResponse, saveUserProfile, validateProfileUpdate } from '../services/profileService.js';

export async function getProfile(request, response, next) {
  try {
    const user = await User.findById(request.userId);
    if (!user) return response.status(404).json({ message: 'User profile not found.' });
    return response.status(200).json({ profile: profileResponse(user), user: user.toJSON() });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(request, response, next) {
  const validation = validateProfileUpdate(request.body);
  if (!validation.success) return response.status(400).json({ message: validation.error });
  try {
    const user = await saveUserProfile(request.userId, validation.data);
    if (!user) return response.status(404).json({ message: 'User profile not found.' });
    return response.status(200).json({ profile: profileResponse(user), user: user.toJSON() });
  } catch (error) {
    return next(error);
  }
}
