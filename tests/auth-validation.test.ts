import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkRateLimit,
  clearRateLimitBuckets,
} from "../lib/auth/rate-limit.ts";
import {
  sanitizeRedirectPath,
  validateLoginInput,
  validateSignupInput,
} from "../lib/auth/validation.ts";

describe("Authentication validation & security helpers", () => {
  it("accepts valid login credentials and normalizes email", () => {
    const result = validateLoginInput({
      email: "  Maya@Northstar.Studio ",
      password: "Password123",
      redirectTo: "/data",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.email, "maya@northstar.studio");
      assert.equal(result.data.redirectTo, "/data");
    }
  });

  it("rejects invalid login email and short password", () => {
    const result = validateLoginInput({
      email: "not-an-email",
      password: "short",
    });

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.fieldErrors.email);
      assert.ok(result.fieldErrors.password);
    }
  });

  it("prevents open-redirect paths", () => {
    assert.equal(sanitizeRedirectPath("https://evil.example"), "/");
    assert.equal(sanitizeRedirectPath("//evil.example/phish"), "/");
    assert.equal(sanitizeRedirectPath("/\\evil.example"), "/");
    assert.equal(sanitizeRedirectPath("/login"), "/");
    assert.equal(sanitizeRedirectPath("/signup"), "/");
    assert.equal(sanitizeRedirectPath("/methodology"), "/methodology");
  });

  it("enforces signup password rules and confirmation match", () => {
    const weak = validateSignupInput({
      fullName: "Maya Chen",
      agencyName: "Northstar Creative",
      email: "maya@northstar.studio",
      password: "onlyletters",
      confirmPassword: "mismatch",
    });

    assert.equal(weak.ok, false);
    if (!weak.ok) {
      assert.ok(weak.fieldErrors.password);
      assert.ok(weak.fieldErrors.confirmPassword);
    }

    const valid = validateSignupInput({
      fullName: "Maya Chen",
      agencyName: "Northstar Creative",
      email: "maya@northstar.studio",
      password: "Password123",
      confirmPassword: "Password123",
    });

    assert.equal(valid.ok, true);
  });

  it("rate-limits repeated attempts within the configured window", () => {
    clearRateLimitBuckets();
    const t0 = 1_700_000_000_000;

    assert.equal(checkRateLimit("login:127.0.0.1", 2, 60_000, t0).allowed, true);
    assert.equal(
      checkRateLimit("login:127.0.0.1", 2, 60_000, t0 + 1000).allowed,
      true
    );

    const blocked = checkRateLimit("login:127.0.0.1", 2, 60_000, t0 + 2000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);

    // Resets once window expires
    assert.equal(
      checkRateLimit("login:127.0.0.1", 2, 60_000, t0 + 61_000).allowed,
      true
    );
  });
});
