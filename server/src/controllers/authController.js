import { loginUser, registerUser } from '../services/authService.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_PATTERN.test(email);
}

export async function register(request, response, next) {
  const { name, email, password } = request.body ?? {};

  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    name.trim().length > 80 ||
    !isValidEmail(email) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128
  ) {
    return response.status(400).json({
      message: 'Provide a name, valid email, and password of 8 to 128 characters.',
    });
  }

  try {
    const result = await registerUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    return response.status(201).json(result);
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'An account with this email already exists.' });
    }
    return next(error);
  }
}

export async function login(request, response, next) {
  const { email, password } = request.body ?? {};

  if (!isValidEmail(email) || typeof password !== 'string' || password.length > 128) {
    return response.status(400).json({ message: 'Provide a valid email and password.' });
  }

  try {
    const result = await loginUser({ email: email.trim().toLowerCase(), password });
    if (!result) {
      return response.status(401).json({ message: 'Email or password is incorrect.' });
    }
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
