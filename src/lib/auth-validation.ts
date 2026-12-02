export type FieldErrors = Record<string, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string) {
  const value = email.trim();
  if (!value) return 'Enter your email.';
  if (!EMAIL.test(value)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password: string, mode: 'login' | 'create' = 'login') {
  if (!password) return 'Enter your password.';
  if (password.length < 8) return 'Use at least 8 characters.';
  if (mode === 'create' && !/[A-Za-z]/.test(password)) return 'Include at least one letter.';
  if (mode === 'create' && !/\d/.test(password)) return 'Include at least one number.';
  return '';
}

export function validateLogin(input: { email: string; password: string }): FieldErrors {
  return {
    email: validateEmail(input.email),
    password: validatePassword(input.password, 'login'),
  };
}

export function validateRegister(input: {
  firstName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): FieldErrors {
  const firstName = input.firstName.trim();
  let firstNameError = '';
  if (!firstName) firstNameError = 'Enter your first name.';
  else if (firstName.length < 2) firstNameError = 'Enter at least 2 characters.';

  let confirmPassword = '';
  if (!input.confirmPassword) confirmPassword = 'Confirm your password.';
  else if (input.confirmPassword !== input.password) confirmPassword = 'Passwords do not match.';

  return {
    firstName: firstNameError,
    email: validateEmail(input.email),
    password: validatePassword(input.password, 'create'),
    confirmPassword,
  };
}

export function validateForgot(input: { email: string }): FieldErrors {
  return { email: validateEmail(input.email) };
}

export function hasFieldErrors(errors: FieldErrors) {
  return Object.values(errors).some(Boolean);
}
