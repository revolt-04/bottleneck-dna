"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  enterDemoModeAction,
  loginAction,
  type AuthActionState,
} from "@/app/auth/actions";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface LoginFormProps {
  redirectTo: string;
  supabaseConfigured: boolean;
  callbackError?: string | null;
}

export function LoginForm({
  redirectTo,
  supabaseConfigured,
  callbackError,
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="rounded-[26px] border border-[#E6E0D5] bg-white p-6 shadow-[0_2px_12px_rgba(23,22,20,0.04)] sm:p-8">
      <div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
          Welcome back
        </p>
        <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614]">
          Sign in to your workspace
        </h1>
        <p className="mt-1.5 text-sm text-[#6A645C]">
          Enter your work email and password to access your workflow
          diagnostics.
        </p>
      </div>

      {!supabaseConfigured ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-[#E9D7B0] bg-[#FDF6E7] px-4 py-3 text-xs leading-relaxed text-[#7A5411]"
        >
          Sign-in is temporarily unavailable. Please try again shortly.
        </div>
      ) : null}

      {callbackError ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-[#F1C9C0] bg-[#FDF1EE] px-4 py-3 text-xs text-[#A52E18]"
        >
          Email confirmation link expired or invalid. Please sign in or request
          a new account confirmation.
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

      <form action={formAction} className="mt-6 space-y-4" noValidate>
        <input type="hidden" name="redirectTo" value={redirectTo} />

        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-semibold text-[#2E2B27]"
          >
            Work email
          </label>
          <input
            id="login-email"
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
              htmlFor="login-password"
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
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            minLength={8}
            placeholder="••••••••"
            aria-invalid={Boolean(state.fieldErrors?.password)}
            className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9286] focus:border-[#171614] focus:bg-white focus:outline-none"
          />
          {state.fieldErrors?.password ? (
            <p className="mt-1 text-xs text-[#A52E18]">
              {state.fieldErrors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isPending || !supabaseConfigured}
          className="mt-2 flex w-full items-center justify-center rounded-full bg-[#171614] px-5 py-3 text-sm font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      {/* Direct Demo Access (No Sign-Up Required) */}
      <div className="mt-5 space-y-3 border-t border-[#EFEAE0] pt-5">
        <form action={enterDemoModeAction}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-5 py-2.5 text-sm font-semibold text-[#171614] transition-colors hover:border-[#171614] hover:bg-[#F0EBE1]"
          >
            <span
              className="h-2 w-2 rounded-full bg-[#DF8B17]"
              aria-hidden="true"
            />
            Try Demo Workspace (No Sign-Up)
          </button>
        </form>
        <p className="text-center text-[11px] text-[#7A7368]">
          Explore 5 Mumbai demo agency scenarios instantly without creating an
          account.
        </p>
      </div>

      <p className="mt-5 border-t border-[#EFEAE0] pt-4 text-center text-xs text-[#6A645C]">
        New to BOTTLENECK DNA?{" "}
        <Link
          href="/signup"
          className="font-semibold text-[#171614] underline underline-offset-4 hover:text-[#0E5E6F]"
        >
          Create an agency account
        </Link>
      </p>
    </div>
  );
}
