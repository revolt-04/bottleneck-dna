"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  validateLoginInput,
  validateSignupInput,
} from "@/lib/auth/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  readonly status: "idle" | "error" | "success";
  readonly message: string;
  readonly fieldErrors?: Partial<Record<string, string>>;
}

async function getClientKey(action: string): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const realIp = headerStore.get("x-real-ip");
  const ip = forwarded?.split(",")[0]?.trim() || realIp?.trim() || "local";
  return `${action}:${ip}`;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const rate = checkRateLimit(await getClientKey("login"), 10, 5 * 60 * 1000);
  if (!rate.allowed) {
    return {
      status: "error",
      message: `Too many sign-in attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
    };
  }

  const parsed = validateLoginInput({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    redirectTo: String(formData.get("redirectTo") ?? "/"),
  });

  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.message,
      fieldErrors: parsed.fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message:
        error.message === "Email not confirmed"
          ? "Please confirm your email address before signing in."
          : "Invalid email or password. Please check your credentials and try again.",
    };
  }

  redirect(parsed.data.redirectTo);
}

export async function signupAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const rate = checkRateLimit(await getClientKey("signup"), 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return {
      status: "error",
      message: `Too many sign-up attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
    };
  }

  const parsed = validateSignupInput({
    fullName: String(formData.get("fullName") ?? ""),
    agencyName: String(formData.get("agencyName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.message,
      fieldErrors: parsed.fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    };
  }

  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
        agency_name: parsed.data.agencyName,
      },
    },
  });

  if (error) {
    return {
      status: "error",
      message:
        error.status === 422 || error.message.toLowerCase().includes("already")
          ? "An account with this email already exists. Try signing in instead."
          : "Unable to create your account right now. Please try again.",
    };
  }

  if (data.session) {
    redirect("/");
  }

  return {
    status: "success",
    message:
      "Account created. Check your inbox for the confirmation link, then sign in.",
  };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/login");
}
