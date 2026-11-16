import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { requireEmailDelivery, sendAuthEmail } from "@/server/email";
import { loginSchema, registrationSchema } from "@/features/auth/validation";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: ({ user, url }) =>
      sendAuthEmail(user.email, url, "reset"),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: false,
    expiresIn: 3600,
    sendVerificationEmail: ({ user, url }) =>
      sendAuthEmail(user.email, url, "verify"),
  },
  user: {
    additionalFields: {
      timezone: { type: "string", defaultValue: "UTC", input: false },
      currency: { type: "string", defaultValue: "USD", input: false },
      weekStartsOn: { type: "number", defaultValue: 0, input: false },
      dateFormat: { type: "string", defaultValue: "mdy", input: false },
      timeFormat: { type: "string", defaultValue: "12", input: false },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" || ctx.path === "/sign-in/email") {
        const result = (
          ctx.path === "/sign-up/email" ? registrationSchema : loginSchema
        ).safeParse(ctx.body);
        if (!result.success)
          throw new APIError("BAD_REQUEST", {
            message: "Invalid account details.",
          });
        ctx.body = { ...ctx.body, ...result.data };
      }
      if (
        [
          "/sign-up/email",
          "/request-password-reset",
          "/send-verification-email",
        ].includes(ctx.path)
      )
        requireEmailDelivery();
    }),
  },
  logger: {
    level: "error",
    log: () =>
      console.error(
        "Authentication provider error. Check database and email configuration.",
      ),
  },
  onAPIError: { errorURL: "/verify-email" },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    // ponytail: without a trusted proxy header, users share a rate-limit bucket; configure AUTH_IP_HEADER before scaling.
    // Trust only a header that the deployment proxy overwrites, never arbitrary forwarded headers.
    ipAddress: {
      ipAddressHeaders: env.AUTH_IP_HEADER ? [env.AUTH_IP_HEADER] : [],
    },
  },
  plugins: [admin(), nextCookies()],
});
