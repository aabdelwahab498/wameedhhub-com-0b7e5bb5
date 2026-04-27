// Map raw Supabase auth error messages to friendly, inline-displayable strings.
// Returns translated text for the active language.

export type Lang = "en" | "ar";

export interface FriendlyAuthError {
  field?: "email" | "password" | "confirmPassword" | "form";
  message: string;
}

export function mapAuthError(err: unknown, lang: Lang): FriendlyAuthError {
  const raw = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase();

  // Wrong password / bad credentials
  if (raw.includes("invalid login") || raw.includes("invalid credentials") || raw.includes("invalid_credentials")) {
    return {
      field: "password",
      message: lang === "ar" ? "البريد أو كلمة المرور غير صحيحة." : "Email or password is incorrect.",
    };
  }

  // Duplicate account on signup
  if (raw.includes("already registered") || raw.includes("user already") || raw.includes("already exists") || raw.includes("duplicate")) {
    return {
      field: "email",
      message: lang === "ar"
        ? "هذا البريد مسجّل بالفعل. سجّل الدخول أو استخدم 'نسيت كلمة المرور'."
        : "This email is already registered. Sign in instead, or use 'Forgot password'.",
    };
  }

  // Expired / invalid recovery link
  if (
    raw.includes("expired") ||
    raw.includes("invalid token") ||
    raw.includes("token has expired") ||
    raw.includes("otp_expired")
  ) {
    return {
      field: "form",
      message: lang === "ar"
        ? "رابط الاستعادة منتهي الصلاحية. اطلب رابطًا جديدًا."
        : "This reset link has expired. Please request a new one.",
    };
  }

  // Email not confirmed
  if (raw.includes("not confirmed") || raw.includes("email not confirmed")) {
    return {
      field: "email",
      message: lang === "ar"
        ? "لم يتم تأكيد بريدك بعد. افحص صندوق الوارد."
        : "Your email is not confirmed yet. Check your inbox.",
    };
  }

  // Rate limited
  if (raw.includes("rate limit") || raw.includes("too many")) {
    return {
      field: "form",
      message: lang === "ar"
        ? "محاولات كثيرة. حاول بعد قليل."
        : "Too many attempts. Please wait a moment and try again.",
    };
  }

  // Weak / leaked password (HIBP)
  if (raw.includes("pwned") || raw.includes("compromised") || raw.includes("weak_password")) {
    return {
      field: "password",
      message: lang === "ar"
        ? "كلمة مرور ضعيفة أو مسرّبة. اختر كلمة مرور أقوى."
        : "This password is weak or has been leaked. Pick a stronger one.",
    };
  }

  // Password too short
  if (raw.includes("password should be") || raw.includes("at least 6")) {
    return {
      field: "password",
      message: lang === "ar"
        ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل."
        : "Password must be at least 6 characters.",
    };
  }

  // MFA required / invalid factor
  if (raw.includes("mfa") || raw.includes("factor")) {
    return {
      field: "form",
      message: lang === "ar"
        ? "كود التحقق غير صحيح."
        : "Invalid verification code.",
    };
  }

  // Generic fallback
  return {
    field: "form",
    message: err instanceof Error ? err.message : (lang === "ar" ? "حدث خطأ غير متوقع." : "Something went wrong."),
  };
}
