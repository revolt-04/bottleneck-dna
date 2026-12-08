"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signupAction, type AuthActionState } from "@/app/auth/actions";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface SignupFormProps {
  supabaseConfigured: boolean;
}

export function SignupForm({ supabaseConfigured }: SignupFormProps) {
  const [state, formAction, isPending] = useActionState(
    signupAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="rounded-[26px] border border-[#E6E0D5] bg-white p-6 shadow-[0_2px_12px_rgba(23,22,20,0.04)] sm:p-8">
      <div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
          Get started
        </p>
        <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614]">
          Create your agency account
        </h1>
        <p className="mt-1.5 text-sm text-[#6A645C]">
          Set up your profile to explore the interactive agency diagnostics
          dashboard.
        </p>
      </div>

      {!supabaseConfigured ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-[#E9D7B0] bg-[#FDF6E7] px-4 py-3 text-xs leading-relaxed text-[#7A5411]"
        >
          <p className="font-semibold">Supabase environment not configured</p>
          <p className="mt-1">
            Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="font-mono">.env.local</code>, then run the SQL
            migration in <code className="font-mono">supabase/migrations/</code>
            .
          </p>
        </div>
      ) : null}

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-[#F1C9C0] bg-[#FDF1EE] px-4 py-3 text-xs font-medium text-[#A52E18]"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          role="status"
          className="mt-5 rounded-2xl border border-[#C2DFD5] bg-[#EDF7F3] px-4 py-3.5 text-xs leading-relaxed text-[#115E4D]"
        >
          <p className="font-semibold">Confirm your email to continue</p>
          <p className="mt-1">{state.message}</p>
        </div>
      ) : null}

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="signup-fullname"
              className="mb-1.5 block text-xs font-semibold text-[#2E2B27]"
            >
              Full name
            </label>
            <input
              id="signup-fullname"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              placeholder="Maya Chen"
              aria-invalid={Boolean(state.fieldErrors?.fullName)}
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
            />
            {state.fieldErrors?.fullName ? (
              <p className="mt-1 text-xs text-[#A52E18]">
                {state.fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="signup-agency"
              className="mb-1.5 block text-xs font-semibold text-[#2E2B27]"
            >
              Agency name
            </label>
            <input
              id="signup-agency"
              name="agencyName"
              type="text"
              autoComplete="organization"
              required
              placeholder="Northstar Creative"
              aria-invalid={Boolean(state.fieldErrors?.agencyName)}
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
            />
            {state.fieldErrors?.agencyName ? (
              <p className="mt-1 text-xs text-[#A52E18]">
                {state.fieldErrors.agencyName}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1.5 block text-xs font-semibold text-[#2E2B27]"
          >
            Work email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="maya@northstar.studio"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
          />
          {state.fieldErrors?.email ? (
            <p className="mt-1 text-xs text-[#A52E18]">
              {state.fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="signup-password"
              className="block text-xs font-semibold text-[#2E2B27]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-medium text-[#6A645C] hover:text-[#171614]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="signup-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="At least 8 characters with a number"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
          />
          {state.fieldErrors?.password ? (
            <p className="mt-1 text-xs text-[#A52E18]">
              {state.fieldErrors.password}
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-[#7A7368]">
              Minimum 8 characters, including at least one letter and one
              number.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="signup-confirm-password"
            className="mb-1.5 block text-xs font-semibold text-[#2E2B27]"
          >
            Confirm password
          </label>
          <input
            id="signup-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Re-enter your password"
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
          />
          {state.fieldErrors?.confirmPassword ? (
            <p className="mt-1 text-xs text-[#A52E18]">
              {state.fieldErrors.confirmPassword}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isPending || !supabaseConfigured}
          className="mt-2 flex w-full items-center justify-center rounded-full bg-[#171614] px-5 py-3 text-sm font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isPending ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 border-t border-[#EFEAE0] pt-5 text-center text-xs text-[#6A645C]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#171614] underline underline-offset-4 hover:text-[#0E5E6F]"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
