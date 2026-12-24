export type PasswordChecks = {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  special: boolean;
  noPersonal: boolean;
};

export type PasswordStrength = {
  checks: PasswordChecks;
  score: number;
  maxScore: number;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  color: string;
  isStrong: boolean;
};

export const PASSWORD_RULES: { key: keyof PasswordChecks; label: string }[] = [
  { key: 'length', label: 'At least 8 characters' },
  { key: 'upper', label: 'One uppercase letter (A–Z)' },
  { key: 'lower', label: 'One lowercase letter (a–z)' },
  { key: 'number', label: 'One number (0–9)' },
  { key: 'special', label: 'One special character (!@#$…)' },
  { key: 'noPersonal', label: 'Does not contain your username or email name' },
];

export function checkPassword(
  password: string,
  username = '',
  email = ''
): PasswordStrength {
  const emailLocal = email.split('@')[0] ?? '';
  const personalParts = [username.trim(), emailLocal.trim()]
    .map((s) => s.toLowerCase())
    .filter((s) => s.length >= 3);

  const lower = password.toLowerCase();
  const containsPersonal = personalParts.some((part) => lower.includes(part));

  const checks: PasswordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    noPersonal: !containsPersonal,
  };

  const score = Object.values(checks).filter(Boolean).length;
  const maxScore = Object.keys(checks).length;

  let label: PasswordStrength['label'] = 'Weak';
  let color = '#C66B62';

  if (score >= maxScore) {
    label = 'Strong';
    color = '#4f644d';
  } else if (score === maxScore - 1) {
    label = 'Good';
    color = '#829580';
  } else if (score >= 3) {
    label = 'Fair';
    color = '#D8AD65';
  }

  return {
    checks,
    score,
    maxScore,
    label,
    color,
    isStrong: score === maxScore,
  };
}