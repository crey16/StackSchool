/**
 * Client-side password validation rules that mirror the backend password_utils.py.
 * All rules must pass before the form submits.
 */

export interface PasswordRule {
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    label: "At least 8 characters",
    test: (p) => p.length >= 8,
  },
  {
    label: "At least 1 uppercase letter",
    test: (p) => /[A-Z]/.test(p),
  },
  {
    label: "At least 1 lowercase letter",
    test: (p) => /[a-z]/.test(p),
  },
  {
    label: "At least 1 digit (0-9)",
    test: (p) => /\d/.test(p),
  },
  {
    label: "At least 1 special character",
    test: (p) => /[!@#$%^&*()\-_=+\[\]{};':"\\|,.<>/?`~]/.test(p),
  },
];

export function isPasswordValid(password: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(password));
}
