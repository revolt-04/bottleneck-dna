import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create your BOTTLENECK DNA agency account to diagnose hidden approval queues and dependency bottlenecks.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SignupPage() {
  const supabaseConfigured = isSupabaseConfigured();

  return <SignupForm supabaseConfigured={supabaseConfigured} />;
}
