export interface LoginInput {
  readonly email: string;
  readonly password: string;
  readonly redirectTo: string;
}

export interface SignupInput {
  readonly fullName: string;
  readonly agencyName: string;
  readonly email: string;
  readonly password: string;
  readonly confirmPassword: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly message: string;
      readonly fieldErrors: Partial<Record<string, string>>;
    };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;

export function sanitizeText(value: string, maxLength = 120): string {
  return value.replace(CONTROL_CHARS_REGEX, "").trim().slice(0, maxLength);
}

/**
 * Prevents open-redirect attacks by allowing only relative internal paths
 * that start with a single "/" and do not resolve to protocol-relative URLs.
 */
export function sanitizeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/"
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  if (trimmed === "/login" || trimmed === "/signup") {
    return fallback;
  }
  return trimmed;
}

export function validateLoginInput(raw: {
  email: string;
  password: string;
  redirectTo?: string | null;
}): ValidationResult<LoginInput> {
  const email = sanitizeText(raw.email, 254).toLowerCase();
  const password = raw.password;
  const fieldErrors: Partial<Record<string, string>> = {};

  if (!email) {
    fieldErrors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Password is required.";
  } else if (password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      email,
      password,
      redirectTo: sanitizeRedirectPath(raw.redirectTo),
    },
  };
}

export function validateSignupInput(raw: {
  fullName: string;
  agencyName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): ValidationResult<SignupInput> {
  const fullName = sanitizeText(raw.fullName, 120);
  const agencyName = sanitizeText(raw.agencyName, 120);
  const email = sanitizeText(raw.email, 254).toLowerCase();
  const password = raw.password;
  const confirmPassword = raw.confirmPassword;
  const fieldErrors: Partial<Record<string, string>> = {};

  if (fullName.length < 2) {
    fieldErrors.fullName = "Enter your full name (at least 2 characters).";
  }

  if (agencyName.length < 2) {
    fieldErrors.agencyName = "Enter your agency or studio name.";
  }

  if (!email) {
    fieldErrors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Enter a valid work email address.";
  }

  if (password.length < 8) {
    fieldErrors.password = "Password must be at least 8 characters.";
  } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    fieldErrors.password =
      "Password must include at least one letter and one number.";
  }

  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Please review the fields below.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      fullName,
      agencyName,
      email,
      password,
      confirmPassword,
    },
  };
}
