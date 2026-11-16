// Run: node --import tsx scripts/check-auth.ts
// Uses the real auth configuration with an in-memory adapter and captured emails.
import assert from "node:assert/strict";
import {
  preferencesSchema,
  defaultPreferences,
} from "../src/features/settings/preferences";
import { authErrorMessage, resetSchema } from "../src/features/auth/validation";

async function main() {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: "postgresql://test:test@localhost/test",
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
    RESEND_API_KEY: "test-only-key",
    EMAIL_FROM: "test@example.test",
  });
  delete process.env.AUTH_IP_HEADER;
  const [{ auth }, { betterAuth }, { memoryAdapter }] = await Promise.all([
    import("../src/server/auth"),
    import("better-auth"),
    import("better-auth/adapters/memory"),
  ]);
  const emails: { kind: string; url: string }[] = [];
  const database = {
    user: [],
    session: [],
    account: [],
    verification: [],
    rateLimit: [],
  };
  const options = {
    ...auth.options,
    database: memoryAdapter(database),
    logger: { disabled: true },
    emailVerification: {
      ...auth.options.emailVerification,
      sendVerificationEmail: async ({ url }: { url: string }) => {
        emails.push({ kind: "verify", url });
      },
    },
    emailAndPassword: {
      ...auth.options.emailAndPassword,
      sendResetPassword: async ({ url }: { url: string }) => {
        emails.push({ kind: "reset", url });
      },
    },
  };
  const testAuth = betterAuth(options);
  const request = (path: string, body?: object, cookie = "") =>
    testAuth.handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
          Cookie: cookie,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    );
  const credentials = {
    email: "person@example.test",
    password: "test-password-123",
  };
  assert.equal(
    (await request("/sign-up/email", { ...credentials, name: "X" })).status,
    400,
  );
  const signup = await request("/sign-up/email", {
    ...credentials,
    name: "Test Person",
  });
  assert.equal(signup.status, 200, await signup.text());
  assert.equal(emails.length, 1);
  assert.equal((await request("/sign-in/email", credentials)).status, 403);
  const verification = await testAuth.handler(new Request(emails[0].url));
  assert.ok(verification.status < 400);
  const login = await request("/sign-in/email", credentials);
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie")!.split(";")[0];
  const session = await (
    await request("/get-session", undefined, cookie)
  ).json();
  assert.equal(session.user.emailVerified, true);
  assert.equal(session.user.role, "user");
  assert.equal(session.user.timezone, "UTC");
  await request(
    "/update-user",
    { timezone: "America/New_York", role: "admin" },
    cookie,
  );
  const unchanged = await (
    await request("/get-session", undefined, cookie)
  ).json();
  assert.equal(unchanged.user.timezone, "UTC");
  assert.equal(unchanged.user.role, "user");
  assert.equal(
    (
      await request("/request-password-reset", {
        email: credentials.email,
        redirectTo: "/reset-password",
      })
    ).status,
    200,
  );
  const callback = await testAuth.handler(
    new Request(emails.find((email) => email.kind === "reset")!.url),
  );
  const token = new URL(
    callback.headers.get("location")!,
    "http://localhost:3000",
  ).searchParams.get("token");
  assert.ok(token);
  const newPassword = "different-password-456";
  assert.equal(
    (await request("/reset-password", { token, newPassword })).status,
    200,
  );
  assert.equal(
    (await request("/reset-password", { token, newPassword })).status,
    400,
  );
  assert.equal(
    await (await request("/get-session", undefined, cookie)).json(),
    null,
  );
  assert.equal((await request("/sign-in/email", credentials)).status, 401);
  assert.equal(
    (await request("/sign-in/email", { ...credentials, password: newPassword }))
      .status,
    200,
  );
  // A second auth instance shares the database rate-limit counters.
  const secondInstance = betterAuth(options);
  await request("/sign-in/email", {
    ...credentials,
    password: "wrong-password",
  });
  const limited = await secondInstance.handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify(credentials),
    }),
  );
  assert.equal(limited.status, 429);
  assert.ok(
    preferencesSchema.safeParse({
      ...defaultPreferences,
      timezone: "Asia/Kathmandu",
      currency: "NPR",
      weekStartsOn: 1,
    }).success,
  );
  for (const invalid of [
    { timezone: "invalid" },
    { currency: "FAKE" },
    { weekStartsOn: 9 },
    { timeFormat: "25" },
    { dateFormat: "bad" },
  ]) {
    assert.equal(
      preferencesSchema.safeParse({ ...defaultPreferences, ...invalid })
        .success,
      false,
    );
  }
  assert.equal(
    "userId" in
      preferencesSchema.parse({
        ...defaultPreferences,
        userId: "another-user",
      }),
    false,
  );
  assert.equal(
    resetSchema.safeParse({
      password: "test-password",
      confirmPassword: "different",
    }).success,
    false,
  );
  assert.match(authErrorMessage({ status: 429 }), /Too many/);
  assert.doesNotMatch(
    authErrorMessage({ status: 503 }),
    /incorrect|already exist/,
  );
  // Check the actual delivery helper without sending email or using live credentials.
  const { sendAuthEmail } = await import("../src/server/email");
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "https://api.resend.com/emails");
      const body = JSON.parse(String(options?.body));
      assert.deepEqual(body.to, ["person@example.test"]);
      assert.match(body.text, /test-token/);
      return new Response(JSON.stringify({ id: "test-email" }), {
        status: 200,
      });
    };
    await sendAuthEmail(
      "person@example.test",
      "http://localhost:3000/verify-email?token=test-token",
      "verify",
    );
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(
      () =>
        sendAuthEmail(
          "person@example.test",
          "http://localhost:3000/reset-password?token=test-token",
          "reset",
        ),
      /temporarily unavailable/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
  // Missing mail configuration fails before a registration can create an account.
  const { env } = await import("../src/env");
  env.RESEND_API_KEY = "";
  assert.equal(
    (
      await request("/sign-up/email", {
        ...credentials,
        email: "second@example.test",
        name: "Second Person",
      })
    ).status,
    503,
  );
  assert.equal(database.user.length, 1);
  console.log(
    "Auth checks passed: verification, reset token reuse, session revocation, rate limiting across instances, protected fields, preferences, and missing email configuration.",
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
