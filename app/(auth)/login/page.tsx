import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to BOTTLENECK DNA to inspect your creative agency's workflow bottlenecks and deterministic formulas.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const redirectTo = sanitizeRedirectPath(params.next, "/");
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <LoginForm
      redirectTo={redirectTo}
      supabaseConfigured={supabaseConfigured}
      callbackError={params.error ?? null}
    />
  );
}
